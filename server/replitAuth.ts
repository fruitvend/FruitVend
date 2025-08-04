import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";

if (!process.env.REPLIT_DOMAINS) {
  throw new Error("Environment variable REPLIT_DOMAINS not provided");
}

const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: true,
      maxAge: sessionTtl,
    },
  });
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(
  claims: any,
) {
  await storage.upsertUser({
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
  });
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  const config = await getOidcConfig();

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    const user = {};
    updateUserSession(user, tokens);
    await upsertUser(tokens.claims());
    verified(null, user);
  };

  // Register strategies for all possible domains
  const replitDomains = process.env.REPLIT_DOMAINS!.split(",");
  const allDomains = [...replitDomains];
  
  // Add common custom domains that might be used
  const possibleCustomDomains = ["fruitvend.com", "www.fruitvend.com"];
  for (const customDomain of possibleCustomDomains) {
    if (!allDomains.includes(customDomain)) {
      allDomains.push(customDomain);
    }
  }

  for (const domain of allDomains) {
    const strategy = new Strategy(
      {
        name: `replitauth:${domain}`,
        config,
        scope: "openid email profile offline_access",
        callbackURL: `https://${domain}/api/callback`,
      },
      verify,
    );
    passport.use(strategy);
  }

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    const strategyName = `replitauth:${req.hostname}`;
    
    // Check if strategy exists, fallback to first available domain if not
    const availableStrategies = Object.keys((passport as any)._strategies);
    let finalStrategy = strategyName;
    
    if (!availableStrategies.includes(strategyName)) {
      // Fallback to the first replit domain strategy
      const fallbackStrategy = availableStrategies.find(s => s.startsWith('replitauth:'));
      if (fallbackStrategy) {
        finalStrategy = fallbackStrategy;
        console.log(`Strategy ${strategyName} not found, falling back to ${finalStrategy}`);
      } else {
        return res.status(500).json({ 
          message: `No authentication strategy available for domain: ${req.hostname}` 
        });
      }
    }
    
    passport.authenticate(finalStrategy, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"],
    })(req, res, next);
  });

  app.get("/api/callback", (req, res, next) => {
    const strategyName = `replitauth:${req.hostname}`;
    
    // Check if strategy exists, fallback to first available domain if not
    const availableStrategies = Object.keys((passport as any)._strategies);
    let finalStrategy = strategyName;
    
    if (!availableStrategies.includes(strategyName)) {
      // Fallback to the first replit domain strategy
      const fallbackStrategy = availableStrategies.find(s => s.startsWith('replitauth:'));
      if (fallbackStrategy) {
        finalStrategy = fallbackStrategy;
        console.log(`Strategy ${strategyName} not found, falling back to ${finalStrategy}`);
      } else {
        return res.status(500).json({ 
          message: `No authentication strategy available for domain: ${req.hostname}` 
        });
      }
    }
    
    passport.authenticate(finalStrategy, {
      successReturnToOrRedirect: "/",
      failureRedirect: "/api/login",
    })(req, res, next);
  });

  app.get("/api/logout", (req, res) => {
    req.logout(() => {
      res.redirect(
        client.buildEndSessionUrl(config, {
          client_id: process.env.REPL_ID!,
          post_logout_redirect_uri: `${req.protocol}://${req.hostname}`,
        }).href
      );
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  if (!req.isAuthenticated() || !user.expires_at) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    return next();
  }

  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    return next();
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};

// Role-based authorization middleware
export const requireAdmin: RequestHandler = async (req, res, next) => {
  const userId = (req.user as any)?.claims?.sub;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const user = await storage.getUser(userId);
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    return next();
  } catch (error) {
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const requireVendor: RequestHandler = async (req, res, next) => {
  const userId = (req.user as any)?.claims?.sub;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const user = await storage.getUser(userId);
    if (!user || (user.role !== "vendor" && user.role !== "admin")) {
      return res.status(403).json({ message: "Vendor access required" });
    }
    return next();
  } catch (error) {
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const requireCustomer: RequestHandler = async (req, res, next) => {
  const userId = (req.user as any)?.claims?.sub;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const user = await storage.getUser(userId);
    if (!user || !["customer", "vendor", "admin"].includes(user.role || "")) {
      return res.status(403).json({ message: "Access denied" });
    }
    return next();
  } catch (error) {
    return res.status(500).json({ message: "Internal server error" });
  }
};
