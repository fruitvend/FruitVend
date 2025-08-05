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

  // For custom domains, we need to use the Replit domain for the callback
  // but register strategies for all domains that might access the site
  const replitDomains = process.env.REPLIT_DOMAINS!.split(",");
  const primaryReplitDomain = replitDomains[0]; // Use the first (primary) Replit domain
  
  console.log("Primary Replit domain for callbacks:", primaryReplitDomain);
  console.log("Registering authentication strategies for domains:", replitDomains);

  // Register the primary strategy for the Replit domain
  const primaryStrategy = new Strategy(
    {
      name: `replitauth:${primaryReplitDomain}`,
      config,
      scope: "openid email profile offline_access",
      callbackURL: `https://${primaryReplitDomain}/api/callback`,
      // Add parameters to help with consent handling
      params: {
        access_type: 'offline'
      }
    },
    verify,
  );
  passport.use(primaryStrategy);
  console.log(`Registered primary strategy: replitauth:${primaryReplitDomain}`);

  // For custom domains like fruitvend.com, create alias strategies that use the same config
  // but redirect to the Replit domain callback URL
  const customDomains = ["fruitvend.com", "www.fruitvend.com", "localhost"];
  for (const domain of customDomains) {
    const aliasStrategy = new Strategy(
      {
        name: `replitauth:${domain}`,
        config,
        scope: "openid email profile offline_access",
        // Use the primary Replit domain for the callback URL
        callbackURL: `https://${primaryReplitDomain}/api/callback`,
      },
      verify,
    );
    passport.use(aliasStrategy);
    console.log(`Registered alias strategy: replitauth:${domain} -> ${primaryReplitDomain}`);
  }

  // Log all registered strategies for debugging
  const registeredStrategies = Object.keys((passport as any)._strategies);
  console.log("All registered passport strategies:", registeredStrategies);
  
  // Add a debug route to check strategies
  app.get("/api/debug/strategies", (req, res) => {
    res.json({
      hostname: req.hostname,
      availableStrategies: Object.keys((passport as any)._strategies),
      targetStrategy: `replitauth:${req.hostname}`
    });
  });

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    const hostname = req.hostname;
    const strategyName = `replitauth:${hostname}`;
    
    console.log(`\n=== LOGIN REQUEST START ===`);
    console.log(`Timestamp: ${new Date().toISOString()}`);
    console.log(`Hostname: ${hostname}`);
    console.log(`Original URL: ${req.originalUrl}`);
    console.log(`Method: ${req.method}`);
    console.log(`User-Agent: ${req.headers['user-agent']}`);
    console.log(`Referer: ${req.headers.referer}`);
    console.log(`All Headers:`, JSON.stringify(req.headers, null, 2));
    console.log(`Strategy Name: ${strategyName}`);
    
    // Check if strategy exists, fallback to first available domain if not
    const availableStrategies = Object.keys((passport as any)._strategies);
    console.log(`Available strategies: ${availableStrategies.join(', ')}`);
    
    let finalStrategy = strategyName;
    
    if (!availableStrategies.includes(strategyName)) {
      console.log(`Strategy ${strategyName} not found`);
      // Fallback to the first replit domain strategy
      const fallbackStrategy = availableStrategies.find(s => s.startsWith('replitauth:'));
      if (fallbackStrategy) {
        finalStrategy = fallbackStrategy;
        console.log(`Falling back to strategy: ${finalStrategy}`);
      } else {
        console.error(`No replitauth strategies found in: ${availableStrategies.join(', ')}`);
        return res.status(500).json({ 
          message: `No authentication strategy available for domain: ${hostname}`,
          availableStrategies: availableStrategies
        });
      }
    }
    
    console.log(`Final Strategy: ${finalStrategy}`);
    console.log(`=== LOGIN REQUEST END ===\n`);
    
    // Add error handling for the authentication
    try {
      const authenticator = passport.authenticate(finalStrategy, {
        // Remove prompt to let OIDC handle consent naturally
        scope: ["openid", "email", "profile", "offline_access"],
      });
      
      // Wrap the authenticator to catch any errors
      authenticator(req, res, (error: any) => {
        if (error) {
          console.error(`Authentication error for strategy ${finalStrategy}:`, error);
          
          // Check if this is the "Unknown authentication strategy" error
          if (error.message && error.message.includes('Unknown authentication strategy')) {
            console.error('ERROR: This is the "Unknown authentication strategy" error!');
            console.error('Error details:', {
              message: error.message,
              strategy: finalStrategy,
              hostname: hostname,
              availableStrategies: Object.keys((passport as any)._strategies)
            });
          }
          
          // Instead of returning JSON error, redirect to a more user-friendly error page
          console.error(`Redirecting to error page due to auth failure`);
          return res.redirect(`/?error=auth_failed&details=${encodeURIComponent(error.message)}`);
        }
        if (next) next(error);
      });
    } catch (error) {
      console.error(`Error invoking authentication strategy ${finalStrategy}:`, error);
      return res.status(500).json({ 
        message: `Failed to invoke authentication strategy: ${(error as Error).message}`,
        strategy: finalStrategy,
        hostname: hostname
      });
    }
  });

  app.get("/api/callback", (req, res, next) => {
    const hostname = req.hostname;
    
    console.log(`\n=== CALLBACK REQUEST START ===`);
    console.log(`Timestamp: ${new Date().toISOString()}`);
    console.log(`Hostname: ${hostname}`);
    console.log(`Query params:`, req.query);
    console.log(`User-Agent: ${req.headers['user-agent']}`);
    
    // Always use the primary Replit domain strategy for callbacks
    // since that's where the OIDC provider sends the response
    const replitDomains = process.env.REPLIT_DOMAINS!.split(",");
    const primaryDomain = replitDomains[0];
    const primaryStrategy = `replitauth:${primaryDomain}`;
    
    console.log(`Primary Domain: ${primaryDomain}`);
    console.log(`Using Strategy: ${primaryStrategy}`);
    console.log(`Available Strategies: ${Object.keys((passport as any)._strategies).join(', ')}`);
    console.log(`=== CALLBACK REQUEST END ===\n`);
    
    const authenticator = passport.authenticate(primaryStrategy, {
      successReturnToOrRedirect: "/",
      failureRedirect: "/?error=auth_callback_failed",
      failureFlash: false,
      // Add session false to avoid session issues
      session: true
    });
    
    // Wrap to catch callback errors too
    authenticator(req, res, (error: any) => {
      if (error) {
        console.error(`\n=== CALLBACK ERROR ===`);
        console.error(`Timestamp: ${new Date().toISOString()}`);
        console.error(`Error:`, error);
        console.error(`Strategy: ${primaryStrategy}`);
        console.error(`Hostname: ${hostname}`);
        
        if (error.message && error.message.includes('Unknown authentication strategy')) {
          console.error('ERROR: "Unknown authentication strategy" error in CALLBACK!');
          console.error('Available strategies:', Object.keys((passport as any)._strategies));
        }
        
        console.error(`=== CALLBACK ERROR END ===\n`);
        
        // Redirect to error page instead of JSON response for better UX
        return res.redirect(`/?error=callback_failed&details=${encodeURIComponent(error.message)}`);
      }
      if (next) next(error);
    });
  });

  // Add a consent route to handle OIDC consent issues
  app.get("/api/auth/consent", (req, res) => {
    console.log(`\n=== CONSENT ROUTE HIT ===`);
    console.log(`Timestamp: ${new Date().toISOString()}`);
    console.log(`Hostname: ${req.hostname}`);
    console.log(`Query params:`, req.query);
    console.log(`Headers:`, req.headers);
    console.log(`=== CONSENT ROUTE END ===\n`);
    
    // Redirect back to login with a fresh attempt
    res.redirect('/api/login');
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
