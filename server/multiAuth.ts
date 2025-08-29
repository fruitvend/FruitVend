import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as GitHubStrategy } from "passport-github2";
import { Strategy as AppleStrategy } from "passport-apple";
import type { Express } from "express";
import { storage } from "./storage";

export async function setupMultiProviderAuth(app: Express) {
  // Google OAuth Strategy
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use('google', new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: `/api/auth/google/callback`,
    }, async (accessToken, refreshToken, profile, done) => {
      try {
        const userData = {
          id: `google_${profile.id}`,
          email: profile.emails?.[0]?.value || null,
          firstName: profile.name?.givenName || null,
          lastName: profile.name?.familyName || null,
          profileImageUrl: profile.photos?.[0]?.value || null,
          authProvider: 'google',
        };

        const user = await storage.upsertUser(userData);
        const sessionUser = {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          profileImageUrl: user.profileImageUrl,
          authProvider: 'google',
        };
        
        return done(null, sessionUser);
      } catch (error) {
        return done(error, null);
      }
    }));

    // Google routes
    app.get('/api/auth/google', passport.authenticate('google', {
      scope: ['profile', 'email']
    }));

    app.get('/api/auth/google/callback', 
      passport.authenticate('google', { failureRedirect: '/auth?error=google' }),
      (req, res) => {
        res.redirect('/marketplace');
      }
    );
  }

  // GitHub OAuth Strategy
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    passport.use('github', new GitHubStrategy({
      clientID: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackURL: `/api/auth/github/callback`,
    }, async (accessToken, refreshToken, profile, done) => {
      try {
        const userData = {
          id: `github_${profile.id}`,
          email: profile.emails?.[0]?.value || null,
          firstName: profile.displayName?.split(' ')[0] || profile.username || null,
          lastName: profile.displayName?.split(' ').slice(1).join(' ') || null,
          profileImageUrl: profile.photos?.[0]?.value || null,
          authProvider: 'github',
        };

        const user = await storage.upsertUser(userData);
        const sessionUser = {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          profileImageUrl: user.profileImageUrl,
          authProvider: 'github',
        };
        
        return done(null, sessionUser);
      } catch (error) {
        return done(error, null);
      }
    }));

    // GitHub routes
    app.get('/api/auth/github', passport.authenticate('github', {
      scope: ['user:email']
    }));

    app.get('/api/auth/github/callback', 
      passport.authenticate('github', { failureRedirect: '/auth?error=github' }),
      (req, res) => {
        res.redirect('/marketplace');
      }
    );
  }

  // Apple OAuth Strategy
  if (process.env.APPLE_CLIENT_ID && process.env.APPLE_CLIENT_SECRET) {
    passport.use('apple', new AppleStrategy({
      clientID: process.env.APPLE_CLIENT_ID,
      teamID: process.env.APPLE_TEAM_ID || '',
      keyID: process.env.APPLE_KEY_ID || '',
      privateKeyString: process.env.APPLE_CLIENT_SECRET,
      callbackURL: `/api/auth/apple/callback`,
    }, async (accessToken, refreshToken, idToken, profile, done) => {
      try {
        const userData = {
          id: `apple_${profile.id}`,
          email: profile.email || null,
          firstName: profile.name?.firstName || null,
          lastName: profile.name?.lastName || null,
          profileImageUrl: null,
          authProvider: 'apple',
        };

        const user = await storage.upsertUser(userData);
        const sessionUser = {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          profileImageUrl: user.profileImageUrl,
          authProvider: 'apple',
        };
        
        return done(null, sessionUser);
      } catch (error) {
        return done(error, null);
      }
    }));

    // Apple routes
    app.get('/api/auth/apple', passport.authenticate('apple'));

    app.get('/api/auth/apple/callback', 
      passport.authenticate('apple', { failureRedirect: '/auth?error=apple' }),
      (req, res) => {
        res.redirect('/marketplace');
      }
    );
  }

  // X (Twitter) OAuth Strategy
  // Note: X OAuth requires special handling for OAuth 2.0
  if (process.env.X_CLIENT_ID && process.env.X_CLIENT_SECRET) {
    // X OAuth implementation would go here
    // For now, we'll create placeholder routes
    app.get('/api/auth/x', (req, res) => {
      res.redirect('/auth?error=x_not_configured');
    });
  }

  // Replit OAuth (existing) - just create the route redirect
  app.get('/api/auth/replit', (req, res) => {
    res.redirect('/api/login');
  });
}