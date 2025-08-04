import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as GitHubStrategy } from "passport-github2";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser } from "@shared/schema";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const scryptAsync = promisify(scrypt);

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
      createTableIfMissing: false // Changed to false to avoid duplicate index errors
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

  // Local Strategy for email/username and password authentication
  passport.use(
    new LocalStrategy(
      { usernameField: "emailOrUsername" },
      async (emailOrUsername, password, done) => {
        try {
          // Try to find user by email first, then by username
          let user = await storage.getUserByEmail(emailOrUsername);
          if (!user) {
            user = await storage.getUserByUsername(emailOrUsername);
          }
          
          if (!user || !user.password || !(await comparePasswords(password, user.password))) {
            return done(null, false, { message: "Invalid credentials" });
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
                username: email.split('@')[0] + '_google', // Generate username from email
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

  // GitHub OAuth Strategy
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    passport.use(
      new GitHubStrategy(
        {
          clientID: process.env.GITHUB_CLIENT_ID,
          clientSecret: process.env.GITHUB_CLIENT_SECRET,
          callbackURL: "/api/auth/github/callback",
        },
        async (accessToken: string, refreshToken: string, profile: any, done: any) => {
          try {
            const email = profile.emails?.[0]?.value;
            const username = profile.username;
            
            if (!email) {
              return done(new Error("No email found in GitHub profile"), undefined);
            }

            // Check if user exists by email or username
            let user = await storage.getUserByEmail(email);
            if (!user && username) {
              user = await storage.getUserByUsername(username);
            }
            
            if (!user) {
              // Create new user from GitHub profile
              user = await storage.upsertUser({
                email,
                username: username || email.split('@')[0] + '_github',
                firstName: profile.displayName?.split(' ')[0] || "",
                lastName: profile.displayName?.split(' ').slice(1).join(' ') || "",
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

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: string, done) => {
    const user = await storage.getUser(id);
    done(null, user);
  });

  // Registration route
  app.post("/api/register", async (req, res, next) => {
    try {
      const { firstName, lastName, email, username, password } = req.body;
      
      // Check if user already exists by email or username
      const existingUserByEmail = await storage.getUserByEmail(email);
      if (existingUserByEmail) {
        return res.status(400).json({ error: "User with this email already exists" });
      }
      
      const existingUserByUsername = await storage.getUserByUsername(username);
      if (existingUserByUsername) {
        return res.status(400).json({ error: "Username already taken" });
      }

      // Create new user with hashed password
      const hashedPassword = await hashPassword(password);
      const user = await storage.upsertUser({
        email,
        username,
        firstName,
        lastName,
        password: hashedPassword,
        isVerified: true, // Auto-verify for simplicity
        role: email === "fruitvend123@gmail.com" ? "admin" : "customer",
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

  // Login route
  app.post("/api/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) return next(err);
      if (!user) {
        return res.status(400).json({ error: info?.message || "Invalid credentials" });
      }
      
      req.login(user, async (err) => {
        if (err) return next(err);
        
        // Check if user has vendor account for redirection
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
        // Check if user has vendor account for redirection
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
        res.redirect(isVendor ? "/vendor-dashboard" : "/");
      }
    );
  }

  // GitHub OAuth Routes
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    app.get("/api/auth/github", 
      passport.authenticate("github", { scope: ["user:email"] })
    );

    app.get("/api/auth/github/callback",
      passport.authenticate("github", { failureRedirect: "/auth" }),
      async (req, res) => {
        // Check if user has vendor account for redirection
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
        res.redirect(isVendor ? "/vendor-dashboard" : "/");
      }
    );
  }
}

export const isAuthenticated = (req: any, res: any, next: any) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Unauthorized" });
};