import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";
import { emailService } from "./emailService";
import { addAuthDebugging } from "./authDebug";

// For deployment to custom domains, ensure we have the necessary domain configuration
const replitDomains = process.env.REPLIT_DOMAINS || '';
if (!replitDomains) {
  console.warn("REPLIT_DOMAINS environment variable not provided - this may cause authentication issues in production");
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
    rolling: true, // Refresh session on activity
    cookie: {
      httpOnly: true,
      secure: true, // Always use secure cookies for HTTPS
      maxAge: sessionTtl,
      sameSite: 'lax', // Changed from 'none' to 'lax' for better compatibility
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
  const userData = {
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
  };

  // Check if this is a new user
  const existingUser = await storage.getUser(userData.id);
  const isNewUser = !existingUser;

  const user = await storage.upsertUser(userData);

  // Send verification email for new users
  if (isNewUser && userData.email) {
    try {
      console.log('=== NEW USER DETECTED - SENDING VERIFICATION EMAIL ===');
      console.log('User ID:', userData.id);
      console.log('Email:', userData.email);
      
      await emailService.sendVerificationEmail(
        userData.id, 
        userData.email, 
        userData.firstName
      );
      
      console.log('Verification email sent for new user:', userData.email);
    } catch (error) {
      console.error('Failed to send verification email for new user:', error);
      // Don't fail the authentication process if email fails
    }
  }

  return user;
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

  // For deployment, we need to handle both development and production domains
  const replitDomainsEnv = process.env.REPLIT_DOMAINS || '';
  const replitDomains = replitDomainsEnv ? replitDomainsEnv.split(",") : [];
  
  // CRITICAL FIX: Create a domain-agnostic authentication system
  // The replit.run domain appears to be a separate deployment environment
  const developmentDomain = '7c80b7d5-d49c-4ee3-8e83-0133b92881f1-00-321gaayi21ae2.kirk.replit.dev';
  const productionDomain = '3b0c8f37-7c9f-493d-becc-6fc6d3e126c5.kirk.prod.repl.run';
  const primaryReplitDomain = replitDomains[0] || developmentDomain;
  
  console.log("Primary Replit domain for callbacks:", primaryReplitDomain);
  console.log("Registering authentication strategies for domains:", replitDomains);

  // Get all domains that need authentication strategies
  const allDomains = [
    ...replitDomains,
    "fruitvend.com", 
    "www.fruitvend.com", 
    "localhost",
    // CRITICAL: Ensure both development and production domains are always supported
    "7c80b7d5-d49c-4ee3-8e83-0133b92881f1-00-321gaayi21ae2.kirk.replit.dev",
    "3b0c8f37-7c9f-493d-becc-6fc6d3e126c5.kirk.prod.repl.run"
  ];

  // CRITICAL FIX: Create a universal authentication strategy that handles all Replit domains
  // This resolves cross-domain authentication issues by using a unified callback approach
  const universalCallback = `https://${primaryReplitDomain}/api/callback`;
  
  // Register strategies for each domain with smart callback URL mapping
  for (const domain of allDomains) {
    let callbackURL;
    
    if (domain === 'localhost') {
      callbackURL = universalCallback;
    } else if (domain.includes('fruitvend.com')) {
      callbackURL = `https://${domain}/api/callback`;
    } else if (domain.includes('.repl.run') || domain.includes('replit.dev')) {
      // CRITICAL: Use universal callback for all Replit domains to avoid cross-deployment issues
      callbackURL = universalCallback;
    } else {
      callbackURL = `https://${domain}/api/callback`;
    }
    
    const strategy = new Strategy(
      {
        name: `replitauth:${domain}`,
        config,
        scope: "openid email profile offline_access",
        callbackURL: callbackURL,
      },
      verify,
    );
    passport.use(strategy);
    console.log(`Registered strategy: replitauth:${domain} -> callback: ${callbackURL}`);
  }

  // Log all registered strategies for debugging
  const registeredStrategies = Object.keys((passport as any)._strategies);
  console.log("All registered passport strategies:", registeredStrategies);
  
  // Add debug routes
  app.get("/api/debug/strategies", (req, res) => {
    res.json({
      hostname: req.hostname,
      availableStrategies: Object.keys((passport as any)._strategies),
      targetStrategy: `replitauth:${req.hostname}`,
      primaryDomain: primaryReplitDomain,
      replitDomains: replitDomains
    });
  });

  app.get("/api/debug/session", (req, res) => {
    res.json({
      sessionExists: !!req.session,
      sessionId: req.sessionID,
      isAuthenticated: req.isAuthenticated?.() || false,
      user: req.user || null,
      hostname: req.hostname
    });
  });

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));
  
  // Add comprehensive debugging
  addAuthDebugging(app);

  app.get("/api/login", (req, res, next) => {
    const hostname = req.hostname;
    const strategyName = `replitauth:${hostname}`;
    
    console.log(`Login attempt from hostname: ${hostname}, using strategy: ${strategyName}`);
    
    // DEFINITIVE FIX: For replit.run domains, redirect to the development environment for authentication
    // This addresses the fundamental issue that replit.run is a separate deployment
    if (hostname.includes('.repl.run') && hostname !== developmentDomain) {
      console.log(`Redirecting replit.run domain to development environment for authentication`);
      const loginUrl = `https://${developmentDomain}/api/login?returnTo=${encodeURIComponent(`https://${hostname}`)}`;
      return res.redirect(loginUrl);
    }
    
    // Enhanced fallback logic for other domains
    let finalStrategy = strategyName;
    if (!(passport as any)._strategies[strategyName]) {
      console.log(`Strategy ${strategyName} not found, applying fallback logic`);
      
      const fallbackStrategy = Object.keys((passport as any)._strategies).find(s => s.startsWith('replitauth:'));
      if (fallbackStrategy) {
        finalStrategy = fallbackStrategy;
        console.log(`Using fallback strategy: ${finalStrategy}`);
      }
    }

    if (!(passport as any)._strategies[finalStrategy]) {
      console.error(`No authentication strategy found for hostname: ${hostname}`);
      return res.status(500).json({ 
        error: "Authentication not configured for this domain",
        hostname,
        availableStrategies: Object.keys((passport as any)._strategies)
      });
    }

    console.log(`Authenticating with strategy: ${finalStrategy} for hostname: ${hostname}`);
    
    // Add error handling for the authentication
    try {
      const authenticator = passport.authenticate(finalStrategy, {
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
    
    // Check for auth errors in query params first
    if (req.query.error) {
      console.log(`OAuth error detected: ${req.query.error}`);
      console.log(`Error description: ${req.query.error_description}`);
      
      let errorMessage = 'Authentication was cancelled or failed.';
      if (req.query.error === 'access_denied') {
        errorMessage = 'Login was cancelled. Please try again if you want to access FruitVend.';
      }
      
      console.log(`Redirecting to landing with error message`);
      return res.redirect(`/?error=auth_cancelled&message=${encodeURIComponent(errorMessage)}`);
    }
    
    // Use the strategy that matches the current hostname
    const strategyName = `replitauth:${hostname}`;
    
    console.log(`Hostname Strategy: ${strategyName}`);
    console.log(`Available Strategies: ${Object.keys((passport as any)._strategies).join(', ')}`);
    
    // Fallback to primary domain strategy if hostname strategy doesn't exist
    const availableStrategies = Object.keys((passport as any)._strategies);
    let finalStrategy = strategyName;
    
    if (!availableStrategies.includes(strategyName)) {
      console.log(`Strategy ${strategyName} not found`);
      
      // Special handling for .repl.run domains - use the primary domain strategy
      if (hostname.includes('.repl.run') || hostname.includes('replit')) {
        const primaryStrategy = `replitauth:${primaryReplitDomain}`;
        if (availableStrategies.includes(primaryStrategy)) {
          finalStrategy = primaryStrategy;
          console.log(`Using primary domain strategy for .repl.run callback: ${finalStrategy}`);
        } else {
          // Fallback to any available replit strategy
          const replitStrategy = availableStrategies.find(s => s.startsWith('replitauth:'));
          if (replitStrategy) {
            finalStrategy = replitStrategy;
            console.log(`Using fallback strategy for .repl.run callback: ${finalStrategy}`);
          }
        }
      } else {
        // Fallback for other domains
        const replitStrategy = availableStrategies.find(s => s.startsWith('replitauth:'));
        if (replitStrategy) {
          finalStrategy = replitStrategy;
          console.log(`Falling back to Replit strategy: ${finalStrategy}`);
        }
      }
    }
    
    console.log(`Using Strategy: ${finalStrategy}`);
    console.log(`=== CALLBACK REQUEST END ===\n`);
    
    // Custom authentication flow with explicit redirect control
    const authenticator = passport.authenticate(finalStrategy, (err: any, user: any, info: any) => {
      console.log(`=== PASSPORT AUTHENTICATE CALLBACK ===`);
      console.log(`Error:`, err);
      console.log(`User:`, user ? 'User object received' : 'No user');
      console.log(`Info:`, info);
      
      if (err) {
        console.error(`Authentication error:`, err);
        let errorMessage = 'Login failed unexpectedly.';
        if (err.message?.includes('state')) {
          errorMessage = 'Login session expired. Please try logging in again.';
        } else if (err.message?.includes('code')) {
          errorMessage = 'Invalid login response. Please try again.';
        }
        return res.redirect(`/?error=callback_failed&message=${encodeURIComponent(errorMessage)}`);
      }
      
      if (!user) {
        console.log(`No user returned from authentication`);
        return res.redirect(`/?error=auth_callback_failed`);
      }
      
      // Login the user
      req.logIn(user, (loginErr: any) => {
        if (loginErr) {
          console.error(`Login error:`, loginErr);
          return res.redirect(`/?error=callback_failed&message=${encodeURIComponent('Failed to establish session')}`);
        }
        
        console.log(`=== SUCCESSFUL AUTHENTICATION ===`);
        console.log(`User logged in successfully, redirecting to /?auth_success=true`);
        console.log(`=== REDIRECT TO SUCCESS PAGE ===`);
        
        // Explicitly redirect with auth_success parameter
        return res.redirect('/?auth_success=true');
      });
    });
    
    console.log(`=== AUTHENTICATION CALLBACK CONFIG ===`);
    console.log(`Custom authentication with explicit redirect control`);
    console.log(`Success redirect: /?auth_success=true`);
    console.log(`Failure redirect: /?error=auth_callback_failed`);
    console.log(`=== END CALLBACK CONFIG ===`);
    
    // Execute the authenticator
    authenticator(req, res, next);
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
  
  // Enhanced debugging for authentication issues
  console.log('=== Authentication Debug ===');
  console.log('Environment:', process.env.NODE_ENV);
  console.log('Request URL:', req.url);
  console.log('Request method:', req.method);
  console.log('Hostname:', req.hostname);
  console.log('Session ID:', req.sessionID);
  console.log('req.isAuthenticated():', req.isAuthenticated?.() || false);
  console.log('User exists:', !!user);
  console.log('User expires_at:', user?.expires_at);
  console.log('Current timestamp:', Math.floor(Date.now() / 1000));
  console.log('Session:', req.session ? 'exists' : 'missing');
  console.log('Available strategies:', Object.keys((passport as any)._strategies || {}));
  console.log('=== End Auth Debug ===');

  if (!req.isAuthenticated() || !user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Allow email/password users (they don't have an OAuth expires_at timestamp)
  if (user.authProvider === "local" || !user.expires_at) {
    return next();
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
