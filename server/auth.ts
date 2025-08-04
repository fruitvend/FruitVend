import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as TwitterStrategy } from "passport-twitter";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as ReplitStrategy, type VerifyFunction } from "openid-client/passport";
import * as client from "openid-client";
import memoize from "memoizee";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser } from "@shared/schema";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const scryptAsync = promisify(scrypt);

// Replit OIDC configuration
const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export async function setupAuth(app: Express) {
  const PostgresSessionStore = connectPg(session);
  
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET!,
    resave: false,
    saveUninitialized: false,
    store: new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    }),
    cookie: {
      httpOnly: true,
      secure: false, // Set to true in production with HTTPS
      maxAge: 7 * 24 * 60 * 60 * 1000, // 1 week
    }
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  // Local Strategy for email/password authentication
  passport.use(
    new LocalStrategy(
      { usernameField: "email" },
      async (email, password, done) => {
        try {
          const user = await storage.getUserByEmail(email);
          if (!user || !user.password || !(await comparePasswords(password, user.password))) {
            return done(null, false, { message: "Invalid email or password" });
          }
          return done(null, user);
        } catch (error) {
          return done(error, false);
        }
      }
    )
  );

  // Google OAuth Strategy
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL: "/api/auth/google/callback",
        },
        async (accessToken, refreshToken, profile, done) => {
          try {
            const email = profile.emails?.[0]?.value;
            if (!email) {
              return done(new Error("No email found in Google profile"), undefined);
            }

            // Check if user exists
            let user = await storage.getUserByEmail(email);
            
            if (!user) {
              // Create new user from Google profile
              user = await storage.upsertUser({
                email,
                firstName: profile.name?.givenName || "",
                lastName: profile.name?.familyName || "",
                profileImageUrl: profile.photos?.[0]?.value,
                isVerified: true,
                role: email === "fruitvend123@gmail.com" ? "admin" : "customer",
              });
            }

            return done(null, user);
          } catch (error) {
            return done(error, undefined);
          }
        }
      )
    );
  }

  // Replit OAuth Strategy  
  if (process.env.REPL_ID && process.env.REPLIT_DOMAINS) {
    const config = await getOidcConfig();
    
    const verify: VerifyFunction = async (
      tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
      verified: passport.AuthenticateCallback
    ) => {
      try {
        const claims = tokens.claims();
        const email = claims?.email as string;
        
        if (!email) {
          return verified(new Error("No email found in Replit profile"), undefined);
        }

        // Check if user exists
        let user = await storage.getUserByEmail(email);
        
        if (!user) {
          // Create new user from Replit profile
          user = await storage.upsertUser({
            id: String(claims?.sub || ""),
            email,
            firstName: String(claims?.first_name || ""),
            lastName: String(claims?.last_name || ""),
            profileImageUrl: String(claims?.profile_image_url || ""),
            isVerified: true,
            role: email === "fruitvend123@gmail.com" ? "admin" : "customer",
          });
        }

        verified(null, user);
      } catch (error) {
        verified(error, undefined);
      }
    };

    for (const domain of process.env.REPLIT_DOMAINS.split(",")) {
      const strategy = new ReplitStrategy(
        {
          name: `replitauth:${domain}`,
          config,
          scope: "openid email profile offline_access",
          callbackURL: `https://${domain}/api/auth/replit/callback`,
        },
        verify,
      );
      passport.use(strategy);
    }
  }

  // Twitter OAuth Strategy
  if (process.env.TWITTER_CONSUMER_KEY && process.env.TWITTER_CONSUMER_SECRET) {
    passport.use(
      new TwitterStrategy(
        {
          consumerKey: process.env.TWITTER_CONSUMER_KEY,
          consumerSecret: process.env.TWITTER_CONSUMER_SECRET,
          callbackURL: "/api/auth/twitter/callback",
          includeEmail: true,
        },
        async (token, tokenSecret, profile, done) => {
          try {
            let user = await storage.getUserByEmail(profile.emails?.[0]?.value || '');
            
            if (!user) {
              // Create new user from Twitter profile
              user = await storage.upsertUser({
                id: profile.id,
                email: profile.emails?.[0]?.value || '',
                firstName: profile.displayName?.split(' ')[0] || '',
                lastName: profile.displayName?.split(' ').slice(1).join(' ') || '',
                profileImageUrl: profile.photos?.[0]?.value || '',
              });
            }
            
            return done(null, user);
          } catch (error) {
            return done(error, false);
          }
        }
      )
    );
  }

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: string, done) => {
    const user = await storage.getUser(id);
    done(null, user);
  });

  // OAuth routes now handled below

  // Traditional registration route
  app.post("/api/register", async (req, res, next) => {
    try {
      const { firstName, lastName, email, password } = req.body;
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: "User with this email already exists" });
      }

      // Create new user with hashed password
      const hashedPassword = await hashPassword(password);
      const user = await storage.upsertUser({
        email,
        firstName,
        lastName,
        password: hashedPassword,
        isVerified: true, // Auto-verify for simplicity
        role: email === "fruitvend123@gmail.com" ? "admin" : "customer", // Default role assignment
      });

      // Log them in automatically
      req.login(user, (err) => {
        if (err) return next(err);
        res.status(201).json(user);
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Failed to create account" });
    }
  });

  // Traditional login route
  app.post("/api/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) return next(err);
      if (!user) {
        return res.status(400).json({ error: info?.message || "Invalid credentials" });
      }
      
      req.login(user, async (err) => {
        if (err) return next(err);
        
        // Check if user has vendor account
        let isVendor = false;
        if (user.role === "vendor" || user.role === "admin") {
          isVendor = true;
        } else {
          // Check if user has a vendor profile
          const vendor = await storage.getVendorByUserId(user.id);
          if (vendor) {
            isVendor = true;
            // Update user role to vendor if they have a vendor profile
            await storage.updateUserRole(user.id, "vendor");
            user.role = "vendor";
          }
        }
        
        res.json({
          ...user,
          isVendor,
          redirectTo: isVendor ? "/vendor-dashboard" : "/"
        });
      });
    })(req, res, next);
  });

  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(req.user);
  });

  // Google OAuth Routes
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    app.get("/api/auth/google", 
      passport.authenticate("google", { scope: ["profile", "email"] })
    );

    app.get("/api/auth/google/callback",
      passport.authenticate("google", { failureRedirect: "/auth" }),
      async (req, res) => {
        // Check if user has vendor account
        const user = req.user as SelectUser;
        let isVendor = false;
        
        if (user.role === "vendor" || user.role === "admin") {
          isVendor = true;
        } else {
          // Check if user has a vendor profile
          const vendor = await storage.getVendorByUserId(user.id);
          if (vendor) {
            isVendor = true;
            // Update user role to vendor if they have a vendor profile
            await storage.updateUserRole(user.id, "vendor");
          }
        }
        
        // Redirect based on user type
        if (isVendor) {
          res.redirect("/vendor-dashboard");
        } else {
          res.redirect("/");
        }
      }
    );
  } else {
    app.get("/api/auth/google", (req, res) => {
      res.status(400).json({ error: "Google OAuth not configured" });
    });
  }

  // Twitter OAuth placeholder
  app.get("/api/auth/twitter", (req, res) => {
    res.status(400).json({ error: "Twitter OAuth not configured" });
  });

  // Replit OAuth Routes
  if (process.env.REPL_ID && process.env.REPLIT_DOMAINS) {
    app.get("/api/auth/replit", (req, res, next) => {
      passport.authenticate(`replitauth:${req.hostname}`, {
        prompt: "login consent",
        scope: ["openid", "email", "profile", "offline_access"],
      })(req, res, next);
    });

    app.get("/api/auth/replit/callback", (req, res, next) => {
      passport.authenticate(`replitauth:${req.hostname}`, {
        failureRedirect: "/auth",
      }, async (err: any, user: any) => {
        if (err || !user) {
          return res.redirect("/auth");
        }

        req.login(user, async (loginErr) => {
          if (loginErr) {
            return res.redirect("/auth");
          }

          // Check if user has vendor account
          let isVendor = false;
          if (user.role === "vendor" || user.role === "admin") {
            isVendor = true;
          } else {
            // Check if user has a vendor profile
            const vendor = await storage.getVendorByUserId(user.id);
            if (vendor) {
              isVendor = true;
              // Update user role to vendor if they have a vendor profile
              await storage.updateUserRole(user.id, "vendor");
            }
          }

          // Redirect based on user type
          if (isVendor) {
            res.redirect("/vendor-dashboard");
          } else {
            res.redirect("/");
          }
        });
      })(req, res, next);
    });
  } else {
    app.get("/api/auth/replit", (req, res) => {
      res.status(400).json({ error: "Replit OAuth not configured" });
    });
  }

  // Apple OAuth placeholder
  app.get("/api/auth/apple", (req, res) => {
    res.status(400).json({ error: "Apple OAuth not configured" });
  });
}

export const isAuthenticated = (req: any, res: any, next: any) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Unauthorized" });
};