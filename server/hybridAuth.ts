import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as TwitterStrategy } from "passport-twitter";
import { Strategy as GitHubStrategy } from "passport-github2";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser } from "@shared/schema";
import { randomUUID } from "crypto";
import { sendVerificationEmail, sendWelcomeEmail } from "./emailService";
import jwt from "jsonwebtoken";
import connectPg from "connect-pg-simple";

const scryptAsync = promisify(scrypt);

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

const JWT_SECRET = process.env.JWT_SECRET || randomUUID();

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

export function setupHybridAuth(app: Express) {
  const PostgresSessionStore = connectPg(session);
  const sessionStore = new PostgresSessionStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: true,
  });

  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || randomUUID(),
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  // Local email/password strategy
  passport.use(
    new LocalStrategy(
      { usernameField: "email" },
      async (email, password, done) => {
        try {
          const user = await storage.getUserByEmail(email);
          if (!user) {
            return done(null, false, { message: "Invalid email or password" });
          }
          
          if (!user.emailVerified) {
            return done(null, false, { message: "Please verify your email before logging in" });
          }

          if (!user.password) {
            return done(null, false, { message: "Please use social login for this account" });
          }

          const isValid = await comparePasswords(password, user.password);
          if (!isValid) {
            return done(null, false, { message: "Invalid email or password" });
          }

          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    )
  );

  // Google OAuth strategy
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
            let user = await storage.getUserByEmail(profile.emails?.[0]?.value || "");
            
            if (!user) {
              // Create new user from Google profile
              user = await storage.createUser({
                id: randomUUID(),
                email: profile.emails?.[0]?.value || "",
                firstName: profile.name?.givenName || "",
                lastName: profile.name?.familyName || "",
                profileImageUrl: profile.photos?.[0]?.value,
                emailVerified: true, // Google accounts are pre-verified
                role: profile.emails?.[0]?.value === "fruitvend123@gmail.com" ? "admin" : "customer",
                provider: "google",
                providerId: profile.id,
              });
            } else if (!user.provider) {
              // Link existing email account with Google
              await storage.updateUser(user.id, {
                provider: "google",
                providerId: profile.id,
                profileImageUrl: user.profileImageUrl || profile.photos?.[0]?.value,
              });
            }

            return done(null, user);
          } catch (error) {
            return done(error);
          }
        }
      )
    );
  }

  // Twitter/X OAuth strategy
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
            const email = profile.emails?.[0]?.value;
            let user = email ? await storage.getUserByEmail(email) : null;
            
            if (!user) {
              // Create new user from Twitter profile
              user = await storage.createUser({
                id: randomUUID(),
                email: email || "",
                firstName: profile.displayName?.split(" ")[0] || "",
                lastName: profile.displayName?.split(" ").slice(1).join(" ") || "",
                profileImageUrl: profile.photos?.[0]?.value,
                emailVerified: !!email,
                role: email === "fruitvend123@gmail.com" ? "admin" : "customer",
                provider: "twitter",
                providerId: profile.id,
              });
            } else if (!user.provider) {
              // Link existing email account with Twitter
              await storage.updateUser(user.id, {
                provider: "twitter",
                providerId: profile.id,
                profileImageUrl: user.profileImageUrl || profile.photos?.[0]?.value,
              });
            }

            return done(null, user);
          } catch (error) {
            return done(error);
          }
        }
      )
    );
  }

  // GitHub OAuth strategy
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    passport.use(
      new GitHubStrategy(
        {
          clientID: process.env.GITHUB_CLIENT_ID,
          clientSecret: process.env.GITHUB_CLIENT_SECRET,
          callbackURL: "/api/auth/github/callback",
        },
        async (accessToken, refreshToken, profile, done) => {
          try {
            const email = profile.emails?.[0]?.value;
            let user = email ? await storage.getUserByEmail(email) : null;
            
            if (!user) {
              // Create new user from GitHub profile
              user = await storage.createUser({
                id: randomUUID(),
                email: email || "",
                firstName: profile.displayName?.split(" ")[0] || profile.username || "",
                lastName: profile.displayName?.split(" ").slice(1).join(" ") || "",
                profileImageUrl: profile.photos?.[0]?.value,
                emailVerified: !!email,
                role: email === "fruitvend123@gmail.com" ? "admin" : "customer",
                provider: "github",
                providerId: profile.id,
              });
            } else if (!user.provider) {
              // Link existing email account with GitHub
              await storage.updateUser(user.id, {
                provider: "github",
                providerId: profile.id,
                profileImageUrl: user.profileImageUrl || profile.photos?.[0]?.value,
              });
            }

            return done(null, user);
          } catch (error) {
            return done(error);
          }
        }
      )
    );
  }

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  // Custom email/password routes
  app.post("/api/register", async (req, res) => {
    try {
      const { email, password, firstName, lastName } = req.body;
      
      if (!email || !password || !firstName) {
        return res.status(400).json({ message: "Email, password, and first name are required" });
      }

      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "An account with this email already exists" });
      }

      const hashedPassword = await hashPassword(password);
      const verificationToken = randomUUID();
      
      const user = await storage.createUser({
        id: randomUUID(),
        email,
        password: hashedPassword,
        firstName,
        lastName: lastName || "",
        emailVerified: false,
        verificationToken,
        role: email === "fruitvend123@gmail.com" ? "admin" : "customer",
        provider: "email",
      });

      // Send verification email
      try {
        await sendVerificationEmail(email, firstName, verificationToken);
      } catch (emailError) {
        console.error("Failed to send verification email:", emailError);
        // Continue with registration even if email fails
      }

      res.status(201).json({ 
        message: "Account created successfully. Please check your email to verify your account.",
        userId: user.id 
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  app.post("/api/login", passport.authenticate("local"), (req, res) => {
    res.json({ 
      message: "Login successful", 
      user: req.user 
    });
  });

  app.post("/api/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logout successful" });
    });
  });

  app.get("/api/auth/user", (req, res) => {
    if (req.isAuthenticated()) {
      res.json(req.user);
    } else {
      res.status(401).json({ message: "Unauthorized" });
    }
  });

  // Email verification route
  app.get("/api/verify-email/:token", async (req, res) => {
    try {
      const { token } = req.params;
      const user = await storage.getUserByVerificationToken(token);
      
      if (!user) {
        return res.status(400).json({ message: "Invalid or expired verification token" });
      }

      await storage.updateUser(user.id, {
        emailVerified: true,
        verificationToken: null,
      });

      // Send welcome email
      try {
        await sendWelcomeEmail(user.email!, user.firstName || "");
      } catch (emailError) {
        console.error("Failed to send welcome email:", emailError);
      }

      // Redirect to login page with success message
      res.redirect("/auth?verified=true");
    } catch (error) {
      console.error("Email verification error:", error);
      res.status(500).json({ message: "Verification failed" });
    }
  });

  // Resend verification email
  app.post("/api/resend-verification", async (req, res) => {
    try {
      const { email } = req.body;
      const user = await storage.getUserByEmail(email);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (user.emailVerified) {
        return res.status(400).json({ message: "Email is already verified" });
      }

      const verificationToken = randomUUID();
      await storage.updateUser(user.id, { verificationToken });

      await sendVerificationEmail(email, user.firstName || "", verificationToken);
      
      res.json({ message: "Verification email sent" });
    } catch (error) {
      console.error("Resend verification error:", error);
      res.status(500).json({ message: "Failed to resend verification email" });
    }
  });

  // OAuth routes
  if (process.env.GOOGLE_CLIENT_ID) {
    app.get("/api/auth/google", passport.authenticate("google", { 
      scope: ["profile", "email"] 
    }));
    
    app.get("/api/auth/google/callback", 
      passport.authenticate("google", { failureRedirect: "/auth?error=google" }),
      (req, res) => {
        res.redirect("/");
      }
    );
  }

  if (process.env.TWITTER_CONSUMER_KEY) {
    app.get("/api/auth/twitter", passport.authenticate("twitter"));
    
    app.get("/api/auth/twitter/callback",
      passport.authenticate("twitter", { failureRedirect: "/auth?error=twitter" }),
      (req, res) => {
        res.redirect("/");
      }
    );
  }

  if (process.env.GITHUB_CLIENT_ID) {
    app.get("/api/auth/github", passport.authenticate("github", { 
      scope: ["user:email"] 
    }));
    
    app.get("/api/auth/github/callback",
      passport.authenticate("github", { failureRedirect: "/auth?error=github" }),
      (req, res) => {
        res.redirect("/");
      }
    );
  }
}

// Middleware functions
export const requireAuth = (req: any, res: any, next: any) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Authentication required" });
};

export const requireAdmin = (req: any, res: any, next: any) => {
  if (req.isAuthenticated() && req.user?.role === "admin") {
    return next();
  }
  res.status(403).json({ message: "Admin access required" });
};

export const requireVendor = (req: any, res: any, next: any) => {
  if (req.isAuthenticated() && (req.user?.role === "vendor" || req.user?.role === "admin")) {
    return next();
  }
  res.status(403).json({ message: "Vendor access required" });
};

export const requireCustomer = (req: any, res: any, next: any) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Customer access required" });
};