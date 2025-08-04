import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as TwitterStrategy } from "passport-twitter";
import { Express } from "express";
import session from "express-session";
import { storage } from "./storage";
import { User as SelectUser } from "@shared/schema";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

export function setupAuth(app: Express) {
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
            let user = await storage.getUserByEmail(profile.emails?.[0]?.value || '');
            
            if (!user) {
              // Create new user from Google profile
              user = await storage.upsertUser({
                id: profile.id,
                email: profile.emails?.[0]?.value || '',
                firstName: profile.name?.givenName || '',
                lastName: profile.name?.familyName || '',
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

  // Auth routes
  app.get("/api/auth/google", 
    process.env.GOOGLE_CLIENT_ID ? 
      passport.authenticate("google", { scope: ["profile", "email"] }) : 
      (req, res) => res.status(501).json({ error: "Google OAuth not configured" })
  );
  
  app.get("/api/auth/google/callback", 
    process.env.GOOGLE_CLIENT_ID ?
      passport.authenticate("google", { failureRedirect: "/auth" }) :
      (req, res) => res.redirect("/auth"),
    (req, res) => {
      res.redirect("/");
    }
  );

  app.get("/api/auth/twitter", 
    process.env.TWITTER_CONSUMER_KEY ? 
      passport.authenticate("twitter") : 
      (req, res) => res.status(501).json({ error: "Twitter OAuth not configured" })
  );
  
  app.get("/api/auth/twitter/callback",
    process.env.TWITTER_CONSUMER_KEY ?
      passport.authenticate("twitter", { failureRedirect: "/auth" }) :
      (req, res) => res.redirect("/auth"),
    (req, res) => {
      res.redirect("/");
    }
  );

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
}

export const isAuthenticated = (req: any, res: any, next: any) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Unauthorized" });
};