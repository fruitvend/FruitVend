// Authentication debugging utility for cross-domain issues
import type { Express } from "express";
import passport from "passport";

export function addAuthDebugging(app: Express) {
  // Add a comprehensive debug endpoint
  app.get("/api/debug/auth", (req, res) => {
    const debugInfo = {
      timestamp: new Date().toISOString(),
      hostname: req.hostname,
      protocol: req.protocol,
      originalUrl: req.originalUrl,
      headers: {
        host: req.headers.host,
        'user-agent': req.headers['user-agent'],
        referer: req.headers.referer,
        'x-forwarded-for': req.headers['x-forwarded-for'],
        'x-forwarded-proto': req.headers['x-forwarded-proto'],
      },
      environment: {
        NODE_ENV: process.env.NODE_ENV,
        REPL_ID: process.env.REPL_ID ? '***' : 'NOT_SET',
        DATABASE_URL: process.env.DATABASE_URL ? '***' : 'NOT_SET',
        SESSION_SECRET: process.env.SESSION_SECRET ? '***' : 'NOT_SET',
        REPLIT_DOMAINS: process.env.REPLIT_DOMAINS || 'NOT_SET',
        ISSUER_URL: process.env.ISSUER_URL || 'NOT_SET',
      },
      session: {
        exists: !!req.session,
        sessionId: req.sessionID,
        isAuthenticated: req.isAuthenticated?.() || false,
        hasUser: !!req.user,
        userId: (req.user as any)?.claims?.sub || null,
      },
      passport: {
        availableStrategies: Object.keys((passport as any)._strategies || {}),
        targetStrategy: `replitauth:${req.hostname}`,
      }
    };
    
    res.json(debugInfo);
  });

  // Add a test login endpoint that shows what would happen
  app.get("/api/debug/test-login", (req, res) => {
    const hostname = req.hostname;
    const strategyName = `replitauth:${hostname}`;
    const availableStrategies = Object.keys((passport as any)._strategies || {});
    
    let finalStrategy = strategyName;
    let strategyExists = availableStrategies.includes(strategyName);
    
    if (!strategyExists) {
      // Apply the same fallback logic as the real login
      if (hostname.includes('.repl.run') || hostname.includes('replit')) {
        const fallbackStrategy = availableStrategies.find(s => s.startsWith('replitauth:'));
        if (fallbackStrategy) {
          finalStrategy = fallbackStrategy;
          strategyExists = true;
        }
      }
    }
    
    res.json({
      hostname,
      requestedStrategy: strategyName,
      finalStrategy,
      strategyExists,
      availableStrategies,
      wouldWork: strategyExists,
      loginUrl: strategyExists ? `/api/login` : null,
      error: strategyExists ? null : 'No compatible authentication strategy found'
    });
  });
}