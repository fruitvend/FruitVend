import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import rateLimit from "express-rate-limit";
import { storage } from "./storage";
import { emailService } from "./emailService";
import bcrypt from "bcrypt";
import { setupAuth, isAuthenticated, requireAdmin, requireVendor, requireCustomer } from "./replitAuth";
import {
  ObjectStorageService,
  ObjectNotFoundError,
} from "./objectStorage";
import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-06-20",
});
import { z } from "zod";
import { 
  insertVendorSchema,
  insertCategorySchema,
  insertProductSchema,
  insertTeamSchema,
  insertTeamMembershipSchema,
  insertOrderSchema,
  insertOrderItemSchema,
  insertReviewSchema,
  insertCartItemSchema,
  insertSubscriptionPlanSchema,
  insertVendorSubscriptionSchema,
  insertFeeStructureSchema
} from "@shared/schema";

function buildLocalSessionUser(user: any) {
  return {
    ...user,
    authProvider: "local",
    claims: {
      sub: user.id,
      email: user.email,
      first_name: user.firstName,
      last_name: user.lastName,
    },
  };
}
export async function registerRoutes(app: Express): Promise<Server> {
  // Rate limiting for authentication endpoints
  const authRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 requests per windowMs for auth endpoints
    message: { message: "Too many authentication attempts, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  const passwordResetRateLimit = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour 
    max: 3, // Limit password reset attempts
    message: { message: "Too many password reset requests, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Auth middleware
  await setupAuth(app);

  // Debug endpoint to check authentication status
  app.get('/api/auth/status', (req: any, res) => {
    const isAuth = req.isAuthenticated();
    const userInfo = req.user || null;
    
    res.json({
      isAuthenticated: isAuth,
      hasUser: !!userInfo,
      sessionID: req.sessionID,
      userClaims: userInfo?.claims || null,
      timestamp: new Date().toISOString()
    });
  });

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      // Strip sensitive fields before sending to the client; expose hasPassword so the
      // frontend can conditionally show the password-change form
      const { passwordHash, emailVerificationToken, emailVerificationExpiry, ...safeUser } = user as any;
      res.json({ ...safeUser, hasPassword: !!passwordHash });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User profile management routes
  app.patch('/api/auth/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { firstName, lastName, email } = req.body;
      
      // Basic validation
      if (email && !email.includes('@')) {
        return res.status(400).json({ message: "Invalid email format" });
      }

      // Update user profile
      const updatedUser = await storage.updateUser(userId, {
        firstName: firstName?.trim(),
        lastName: lastName?.trim(),
        email: email?.trim()
      });

      // Strip sensitive fields before sending to the client
      const { passwordHash, emailVerificationToken, emailVerificationExpiry, ...safeUser } = updatedUser as any;
      res.json(safeUser);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  app.post('/api/auth/change-password', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { currentPassword, newPassword } = req.body;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check if this is an OAuth user without a password
      if (!user.passwordHash) {
        return res.status(400).json({ 
          message: "Password changes for OAuth users are managed through your authentication provider (Google, GitHub, Apple). Please update your password in your provider's account settings." 
        });
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isCurrentPasswordValid) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }

      // Hash and update new password
      const hashedNewPassword = await bcrypt.hash(newPassword, 12);
      await storage.updateUserPassword(userId, hashedNewPassword);
      
      res.json({ message: "Password updated successfully" });
    } catch (error) {
      console.error("Error changing password:", error);
      res.status(500).json({ message: "Failed to change password" });
    }
  });

  app.delete('/api/auth/account', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Delete all user-related data
      await storage.deleteUser(userId);
      
      // Log out the user
      req.logout(() => {
        res.json({ message: "Account successfully deleted" });
      });
    } catch (error) {
      console.error("Error deleting account:", error);
      res.status(500).json({ message: "Failed to delete account" });
    }
  });

  // Password reset routes
  app.post('/api/auth/forgot-password', passwordResetRateLimit, async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email || !email.includes('@')) {
        return res.status(400).json({ message: "Valid email address is required" });
      }

      // Check if user exists and has a password (not OAuth-only)
      const user = await storage.getUserByEmail(email);
      
      if (!user) {
        // Don't reveal whether email exists or not for security
        return res.json({ 
          message: "If an account with this email exists, you will receive a password reset link." 
        });
      }

      if (!user.passwordHash) {
        return res.status(400).json({ 
          message: "This account uses social login (Google, GitHub, Apple). Please use the 'Sign in with provider' option instead." 
        });
      }

      // Send password reset email
      const result = await emailService.sendPasswordResetEmail(
        user.id,
        user.email || '',
        user.firstName || undefined
      );

      if (result.success) {
        res.json({ message: "Password reset email sent successfully" });
      } else {
        res.status(500).json({ message: "Failed to send password reset email" });
      }
    } catch (error) {
      console.error("Error sending password reset email:", error);
      res.status(500).json({ message: "Failed to send password reset email" });
    }
  });

  app.post('/api/auth/reset-password', passwordResetRateLimit, async (req, res) => {
    try {
      const { token, newPassword } = req.body;
      
      if (!token || !newPassword) {
        return res.status(400).json({ message: "Token and new password are required" });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters long" });
      }

      // Verify reset token
      const resetToken = await storage.getPasswordResetToken(token);
      
      if (!resetToken) {
        return res.status(400).json({ message: "Invalid or expired reset token" });
      }

      // Hash new password and update user
      const hashedPassword = await bcrypt.hash(newPassword, 12);
      await storage.updateUserPassword(resetToken.userId!, hashedPassword);
      
      // Mark token as used
      await storage.markPasswordResetTokenUsed(resetToken.id!);
      
      res.json({ message: "Password reset successfully" });
    } catch (error) {
      console.error("Error resetting password:", error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  // Email verification routes
  app.post('/api/resend-verification', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || !user.email) {
        return res.status(400).json({ message: "User email not found" });
      }

      if (user.emailVerified) {
        return res.status(400).json({ message: "Email already verified" });
      }

      const result = await emailService.sendVerificationEmail(
        userId,
        user.email,
        user.firstName
      );

      if (result.success) {
        res.json({ message: "Verification email sent successfully" });
      } else {
        res.status(500).json({ message: result.message });
      }
    } catch (error) {
      console.error("Error resending verification email:", error);
      res.status(500).json({ message: "Failed to resend verification email" });
    }
  });

  app.get('/api/verify-email', async (req, res) => {
    try {
      const { token } = req.query;
      
      if (!token || typeof token !== 'string') {
        return res.status(400).json({ 
          success: false,
          message: "Verification token is required" 
        });
      }

      const result = await emailService.verifyEmail(token);
      
      if (result.success) {
        // Redirect to success page
        res.redirect('/?verified=true&message=' + encodeURIComponent(result.message));
      } else {
        // Redirect to error page
        res.redirect('/?verified=false&message=' + encodeURIComponent(result.message));
      }
    } catch (error) {
      console.error("Error verifying email:", error);
      res.redirect('/?verified=false&message=' + encodeURIComponent('Failed to verify email'));
    }
  });

  // OAuth routes
  app.get('/api/auth/google', (req, res) => {
    // Store the referring page for post-login redirect
    const returnTo = req.get('Referer') || '/';
    req.session.returnTo = returnTo;
    
    // Redirect to existing Replit OAuth that handles Google
    res.redirect('/api/login');
  });

  app.get('/api/auth/github', (req, res) => {
    // Store the referring page for post-login redirect
    const returnTo = req.get('Referer') || '/';
    req.session.returnTo = returnTo;
    
    // Redirect to existing Replit OAuth that handles GitHub
    res.redirect('/api/login');
  });

  app.get('/api/auth/apple', (req, res) => {
    // Store the referring page for post-login redirect
    const returnTo = req.get('Referer') || '/';
    req.session.returnTo = returnTo;
    
    // Redirect to existing Replit OAuth that handles Apple
    res.redirect('/api/login');
  });

  // Email signup endpoint
  app.post('/api/auth/email-signup', authRateLimit, async (req, res) => {
    try {
      const { username, email, password } = req.body;

      if (!username || !email || !password) {
        return res.status(400).json({ 
          message: "Username, email, and password are required" 
        });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ 
          message: "An account with this email already exists" 
        });
      }

      // Create user account with unverified email
      const user = await storage.createUser({
        username,
        email,
        firstName: username, // Use username as firstName initially
        emailVerified: false,
        passwordHash: password, // This will be hashed in storage
      });

      // Send verification email
      const result = await emailService.sendVerificationEmail(
        user.id,
        email,
        username
      );

      if (result.success) {
        res.status(201).json({ 
          message: "Account created successfully. Please check your email to verify your account.",
          userId: user.id 
        });
      } else {
        // User was created but email failed to send
        res.status(201).json({ 
          message: "Account created but verification email failed to send. Please try resending.",
          userId: user.id 
        });
      }
    } catch (error: any) {
      console.error("Error in email signup:", error);
      res.status(500).json({ 
        message: "Failed to create account. Please try again." 
      });
    }
  });

  // Email signin endpoint
  app.post('/api/auth/email-signin', authRateLimit, async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ 
          message: "Email and password are required" 
        });
      }

      // Check if user exists
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ 
          message: "Invalid email or password" 
        });
      }

      // Check if user has a password (not OAuth-only)
      if (!user.passwordHash) {
        return res.status(400).json({ 
          message: "This account was created with social login (Replit, Google, GitHub, Apple). Please use 'Continue with Replit' or set up a password first using 'Forgot Password'." 
        });
      }

      // Verify password
      const passwordMatch = await bcrypt.compare(password, user.passwordHash);
      if (!passwordMatch) {
        return res.status(401).json({ 
          message: "Invalid email or password" 
        });
      }

      // For email authentication, we need to create a session manually
      // Since this is email auth (not OAuth), we'll create a minimal session
      req.login(buildLocalSessionUser(user), (err) => {
        if (err) {
          console.error("Error creating session:", err);
          return res.status(500).json({ 
            message: "Failed to create session" 
          });
        }
        
        res.json({ 
          message: "Signed in successfully",
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            emailVerified: user.emailVerified
          }
        });
      });

    } catch (error: any) {
      console.error("Error in email signin:", error);
      res.status(500).json({ 
        message: "Failed to sign in. Please try again." 
      });
    }
  });

  // Production environment diagnostic endpoint
  app.get("/api/debug/production", async (req, res) => {
    try {
      const environmentInfo = {
        nodeEnv: process.env.NODE_ENV || 'development',
        hostname: req.hostname,
        isAuthenticated: req.isAuthenticated?.() || false,
        user: req.user ? {
          id: (req.user as any)?.claims?.sub,
          email: (req.user as any)?.claims?.email
        } : null,
        databaseConnected: !!process.env.DATABASE_URL,
        stripeConfigured: !!(process.env.STRIPE_SECRET_KEY && process.env.VITE_STRIPE_PUBLIC_KEY),
        sessionId: req.sessionID,
        timestamp: new Date().toISOString()
      };

      // Test database connection
      try {
        const planCount = await storage.getAllSubscriptionPlans();
        environmentInfo.databaseTest = {
          success: true,
          planCount: planCount.length
        };
      } catch (dbError) {
        environmentInfo.databaseTest = {
          success: false,
          error: dbError.message
        };
      }

      res.json(environmentInfo);
    } catch (error) {
      res.status(500).json({
        error: "Failed to gather environment info",
        message: error.message
      });
    }
  });

  // Location API routes
  app.post('/api/locations/autocomplete', async (req, res) => {
    try {
      const { input } = req.body;
      
      if (!input || input.length < 2) {
        return res.json({ predictions: [] });
      }

      // Use OpenStreetMap Nominatim API (free, no billing required)
      const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(input)}&format=json&addressdetails=1&limit=7&featuretype=city&accept-language=en`;
      
      const response = await fetch(nominatimUrl, {
        headers: {
          'User-Agent': 'FruitVend/1.0 (fruitvend123@gmail.com)',
          'Accept': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error(`Nominatim API error: ${response.status}`);
      }

      const data = await response.json();

      // Transform Nominatim results to match the expected prediction format
      const predictions = data
        .filter((item: any) => item.addresstype === 'city' || item.addresstype === 'town' || item.addresstype === 'village' || item.addresstype === 'municipality' || item.type === 'city' || item.type === 'administrative' || item.class === 'place' || item.class === 'boundary')
        .slice(0, 5)
        .map((item: any) => {
          const addr = item.address || {};
          const cityName = addr.city || addr.town || addr.village || addr.municipality || addr.county || item.name || item.display_name.split(',')[0].trim();
          const stateParts = [addr.state, addr.country].filter(Boolean).join(', ');
          
          return {
            description: item.display_name,
            place_id: String(item.place_id),
            structured_formatting: {
              main_text: cityName,
              secondary_text: stateParts,
            }
          };
        });

      res.json({ predictions });
    } catch (error) {
      console.error('Location autocomplete error:', error);
      res.status(500).json({ message: 'Failed to fetch location suggestions' });
    }
  });

  // Vendor routes
  app.get('/api/vendors', async (req, res) => {
    try {
      const vendors = await storage.getAllVendors();
      res.json(vendors);
    } catch (error) {
      console.error("Error fetching vendors:", error);
      res.status(500).json({ message: "Failed to fetch vendors" });
    }
  });

  app.get('/api/vendors/nearby', async (req, res) => {
    try {
      const { lat, lng, radius = 25 } = req.query;
      if (!lat || !lng) {
        return res.status(400).json({ message: "Latitude and longitude are required" });
      }
      
      const vendors = await storage.getVendorsByLocation(
        parseFloat(lat as string),
        parseFloat(lng as string),
        parseInt(radius as string)
      );
      res.json(vendors);
    } catch (error) {
      console.error("Error fetching nearby vendors:", error);
      res.status(500).json({ message: "Failed to fetch nearby vendors" });
    }
  });

  app.get('/api/vendors/by-user/:userId', isAuthenticated, async (req, res) => {
    try {
      const { userId } = req.params;
      const vendor = await storage.getVendorByUserId(userId);
      res.json(vendor);
    } catch (error) {
      console.error("Error fetching vendor by user:", error);
      res.status(500).json({ message: "Failed to fetch vendor" });
    }
  });

  app.get('/api/vendors/:vendorId/reviews', async (req, res) => {
    try {
      const reviews = await storage.getReviewsByVendor(req.params.vendorId);
      res.json(
        reviews.map(({ id, rating, comment, createdAt }) => ({
          id,
          rating,
          comment,
          createdAt,
        })),
      );
    } catch (error) {
      console.error("Error fetching vendor reviews:", error);
      res.status(500).json({ message: "Failed to fetch vendor reviews" });
    }
  });

  app.post('/api/vendors/:vendorId/reviews', isAuthenticated, async (req: any, res) => {
    try {
      const vendorId = req.params.vendorId;
      const userId = req.user.claims.sub;
      const reviewData = insertReviewSchema
        .pick({ orderId: true, rating: true, comment: true })
        .parse(req.body);
      const order = await storage.getOrder(reviewData.orderId);

      if (!order || order.userId !== userId || order.vendorId !== vendorId) {
        return res.status(403).json({ message: "You can only review your own order for this vendor" });
      }

      if (order.status !== "delivered") {
        return res.status(400).json({ message: "Reviews are available after an order is delivered" });
      }

      const existingReview = await storage.getReviewByOrderAndUser(order.id, userId);
      if (existingReview) {
        return res.status(409).json({ message: "You have already reviewed this order" });
      }

      const review = await storage.createReview({
        ...reviewData,
        vendorId,
        userId,
      });
      res.status(201).json(review);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Rating must be a whole number from 1 to 5 and the comment must be 2,000 characters or fewer" });
      }
      console.error("Error creating vendor review:", error);
      res.status(500).json({ message: "Failed to create vendor review" });
    }
  });

  // Get a single vendor by ID (public) — must be after specific /by-user and /nearby routes
  app.get('/api/vendors/:vendorId', async (req, res) => {
    try {
      const { vendorId } = req.params;
      const vendor = await storage.getVendor(vendorId);
      if (!vendor) {
        return res.status(404).json({ message: "Vendor not found" });
      }
      res.json(vendor);
    } catch (error) {
      console.error("Error fetching vendor:", error);
      res.status(500).json({ message: "Failed to fetch vendor" });
    }
  });

  app.post('/api/vendors', isAuthenticated, async (req: any, res) => {
    try {
      const vendorData = insertVendorSchema.parse({
        ...req.body,
        userId: req.user.claims.sub
      });
      const vendor = await storage.createVendor(vendorData);
      
      // Send welcome email to new vendor
      try {
        const user = await storage.getUser(req.user.claims.sub);
        if (user?.email && vendor.businessName) {
          await emailService.sendVendorWelcomeEmail(user.email, vendor.businessName);
        }
      } catch (emailError) {
        console.error("Failed to send welcome email:", emailError);
        // Don't fail the vendor creation if email fails
      }
      
      res.status(201).json(vendor);
    } catch (error) {
      console.error("Error creating vendor:", error);
      res.status(500).json({ message: "Failed to create vendor" });
    }
  });

  // Category routes
  app.get('/api/categories', async (req, res) => {
    try {
      const withCount = req.query.withCount === 'true';
      console.log(`[CATEGORIES API] Request from ${req.get('host')} - withCount: ${withCount}`);
      
      if (withCount) {
        const categories = await storage.getCategoriesWithProductCount();
        console.log(`[CATEGORIES API] getCategoriesWithProductCount returned ${categories.length} categories`);
        res.json(categories);
      } else {
        const categories = await storage.getAllCategories();
        console.log(`[CATEGORIES API] getAllCategories returned ${categories.length} categories`);
        res.json(categories);
      }
    } catch (error) {
      console.error("[CATEGORIES API] Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  app.post('/api/categories', isAuthenticated, requireAdmin, async (req, res) => {
    try {
      const categoryData = insertCategorySchema.parse(req.body);
      const category = await storage.createCategory(categoryData);
      res.status(201).json(category);
    } catch (error) {
      console.error("Error creating category:", error);
      res.status(500).json({ message: "Failed to create category" });
    }
  });

  // Product routes
  app.get('/api/products', async (req, res) => {
    try {
      const { vendorId, categoryId, featured, isFeatured, q, location, radius, lat, lng } = req.query;
      
      let products;
      
      // Handle search functionality (including category filtering)
      if (q || location || categoryId) {
        products = await storage.searchProducts({
          query: q as string,
          location: location as string,
          lat: lat ? parseFloat(lat as string) : undefined,
          lng: lng ? parseFloat(lng as string) : undefined,
          radius: radius ? parseInt(radius as string) : undefined,
          categoryId: categoryId as string
        });
      } else if (featured === 'true' || isFeatured === 'true') {
        products = await storage.getFeaturedProducts();
      } else if (vendorId) {
        products = await storage.getProductsByVendor(vendorId as string);
      } else {
        // Return all products when no specific filters
        products = await storage.getAllProducts();
      }
      
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  // Get vendor dashboard statistics
  app.get('/api/vendors/:vendorId/stats', isAuthenticated, async (req, res) => {
    try {
      const vendorId = req.params.vendorId;
      const userId = (req as any).user.claims.sub;
      
      // Verify vendor ownership
      const vendor = await storage.getVendorByUserId(userId);
      if (!vendor || vendor.id !== vendorId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const stats = await storage.getVendorStatistics(vendorId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching vendor stats:", error);
      res.status(500).json({ message: "Failed to fetch vendor statistics" });
    }
  });

  // Get products by vendor
  app.get('/api/products/vendor/:vendorId', async (req, res) => {
    try {
      const { vendorId } = req.params;
      const products = await storage.getProductsByVendor(vendorId);
      res.json(products);
    } catch (error) {
      console.error("Error fetching vendor products:", error);
      res.status(500).json({ message: "Failed to fetch vendor products" });
    }
  });

  // Object storage endpoints for product images
  app.post("/api/objects/upload", isAuthenticated, async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  app.put("/api/product-images", isAuthenticated, async (req, res) => {
    if (!req.body.imageURL) {
      return res.status(400).json({ error: "imageURL is required" });
    }

    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.imageURL,
        {
          owner: (req as any).user.claims.sub,
          visibility: "public",
        },
      );

      res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting product image:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Route to serve private objects
  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post('/api/products', isAuthenticated, requireVendor, async (req, res) => {
    try {
      // Transform form data to match schema expectations
      const transformedData = {
        ...req.body,
        price: typeof req.body.price === 'number' ? req.body.price.toString() : req.body.price,
        stockQuantity: typeof req.body.stockQuantity === 'string' ? parseInt(req.body.stockQuantity) : req.body.stockQuantity,
        availableFrom: req.body.availableFrom && req.body.availableFrom !== '' ? new Date(req.body.availableFrom) : null,
        availableUntil: req.body.availableUntil && req.body.availableUntil !== '' ? new Date(req.body.availableUntil) : null,
        imageUrl: req.body.imageUrl || null,
      };
      
      const productData = insertProductSchema.parse(transformedData);
      const product = await storage.createProduct(productData);
      res.status(201).json(product);
    } catch (error) {
      console.error("Error creating product:", error);
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  // Update product
  app.patch('/api/products/:id', isAuthenticated, requireVendor, async (req, res) => {
    try {
      const productId = req.params.id;
      const userId = (req as any).user.claims.sub;
      
      // Check if product exists and belongs to the vendor
      const existingProduct = await storage.getProduct(productId);
      if (!existingProduct) {
        return res.status(404).json({ message: "Product not found" });
      }

      // Get vendor by user ID to verify ownership
      const vendor = await storage.getVendorByUserId(userId);
      if (!vendor || existingProduct.vendorId !== vendor.id) {
        return res.status(403).json({ message: "You can only edit your own products" });
      }
      
      // Transform form data to match schema expectations
      const transformedData = {
        ...req.body,
        price: typeof req.body.price === 'number' ? req.body.price.toString() : req.body.price,
        stockQuantity: typeof req.body.stockQuantity === 'string' ? parseInt(req.body.stockQuantity) : req.body.stockQuantity,
        availableFrom: req.body.availableFrom && req.body.availableFrom !== '' ? new Date(req.body.availableFrom) : null,
        availableUntil: req.body.availableUntil && req.body.availableUntil !== '' ? new Date(req.body.availableUntil) : null,
      };
      
      const updatedProduct = await storage.updateProduct(productId, transformedData);
      res.json(updatedProduct);
    } catch (error) {
      console.error("Error updating product:", error);
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  // Delete product
  app.delete('/api/products/:id', isAuthenticated, requireVendor, async (req, res) => {
    try {
      const productId = req.params.id;
      const userId = (req as any).user.claims.sub;
      
      // Check if product exists and belongs to the vendor
      const existingProduct = await storage.getProduct(productId);
      if (!existingProduct) {
        return res.status(404).json({ message: "Product not found" });
      }

      // Get vendor by user ID to verify ownership
      const vendor = await storage.getVendorByUserId(userId);
      if (!vendor || existingProduct.vendorId !== vendor.id) {
        return res.status(403).json({ message: "You can only delete your own products" });
      }
      
      await storage.deleteProduct(productId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  // Get single product by ID
  app.get('/api/products/:id', async (req, res) => {
    try {
      const productId = req.params.id;
      const product = await storage.getProduct(productId);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Error fetching product:", error);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  // Team routes
  app.get('/api/teams', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const teams = await storage.getTeamsByUser(userId);
      res.json(teams);
    } catch (error) {
      console.error("Error fetching teams:", error);
      res.status(500).json({ message: "Failed to fetch teams" });
    }
  });

  app.post('/api/teams', isAuthenticated, async (req: any, res) => {
    try {
      const teamData = insertTeamSchema.parse({
        ...req.body,
        ownerId: req.user.claims.sub
      });
      const team = await storage.createTeam(teamData);
      
      // Add creator as admin member
      await storage.addTeamMember({
        teamId: team.id,
        userId: req.user.claims.sub,
        role: 'admin'
      });
      
      res.status(201).json(team);
    } catch (error) {
      // Handle validation errors specifically
      if (error instanceof z.ZodError) {
        console.log("Team creation validation error:", error.errors);
        return res.status(400).json({
          message: "Invalid team data",
          errors: error.errors
        });
      }
      
      // Handle all other server errors
      console.error("Error creating team:", error);
      res.status(500).json({ message: "Failed to create team" });
    }
  });

  app.get('/api/teams/:teamId/members', isAuthenticated, async (req, res) => {
    try {
      const { teamId } = req.params;
      const members = await storage.getTeamMembers(teamId);
      res.json(members);
    } catch (error) {
      console.error("Error fetching team members:", error);
      res.status(500).json({ message: "Failed to fetch team members" });
    }
  });

  app.post('/api/teams/:teamId/members', isAuthenticated, async (req, res) => {
    try {
      const { teamId } = req.params;
      const membershipData = insertTeamMembershipSchema.parse({
        ...req.body,
        teamId
      });
      const membership = await storage.addTeamMember(membershipData);
      res.status(201).json(membership);
    } catch (error) {
      console.error("Error adding team member:", error);
      res.status(500).json({ message: "Failed to add team member" });
    }
  });

  // Order routes
  app.get('/api/orders', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { teamId } = req.query;
      
      let orders;
      if (teamId) {
        orders = await storage.getOrdersByTeam(teamId as string);
      } else {
        orders = await storage.getOrdersByUser(userId);
      }
      
      const ordersWithItems = await Promise.all(
        orders.map(async (order) => {
          const [items, review] = await Promise.all([
            storage.getOrderItems(order.id),
            storage.getReviewByOrderAndUser(order.id, userId),
          ]);
          return { ...order, items, review: review || null };
        }),
      );

      res.json(ordersWithItems);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.post('/api/orders', isAuthenticated, async (req: any, res) => {
    try {
      const orderData = insertOrderSchema.parse({
        ...req.body,
        userId: req.user.claims.sub
      });
      const order = await storage.createOrder(orderData);
      
      // Send order confirmation email to customer
      try {
        const user = await storage.getUser(req.user.claims.sub);
        if (user?.email) {
          await emailService.sendOrderConfirmationEmail(user.email, {
            id: order.id,
            total: order.totalAmount,
            status: order.status
          });
        }
      } catch (emailError) {
        console.error("Failed to send order confirmation email:", emailError);
        // Don't fail the order creation if email fails
      }

      // Send vendor notification emails for each vendor involved in the order
      try {
        // Get order items with product and vendor information
        const orderItems = await storage.getOrderItems(order.id);
        
        // Group items by vendor
        const vendorOrders = new Map();
        
        for (const item of orderItems) {
          const product = await storage.getProduct(item.productId!);
          if (product && product.vendorId) {
            if (!vendorOrders.has(product.vendorId)) {
              vendorOrders.set(product.vendorId, []);
            }
            vendorOrders.get(product.vendorId).push({
              productName: product.name,
              quantity: item.quantity,
              price: product.price
            });
          }
        }
        
        // Send notification to each vendor
        const user = await storage.getUser(req.user.claims.sub);
        for (const [vendorId, items] of Array.from(vendorOrders.entries())) {
          const vendor = await storage.getVendor(vendorId);
          if (vendor?.email) {
            await emailService.sendVendorOrderNotificationEmail(
              vendor.email,
              {
                id: order.id,
                total: order.totalAmount,
                status: order.status,
                items,
                customer: {
                  name: user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Customer',
                  email: user?.email || 'N/A'
                }
              }
            );
          }
        }
      } catch (vendorEmailError) {
        console.error("Failed to send vendor notification emails:", vendorEmailError);
        // Don't fail the order creation if vendor emails fail
      }
      
      res.status(201).json(order);
    } catch (error) {
      console.error("Error creating order:", error);
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  app.patch('/api/orders/:orderId/status', isAuthenticated, async (req, res) => {
    try {
      const { orderId } = req.params;
      const { status } = req.body;
      const userId = (req.user as any)?.claims?.sub;

      // Validate status value
      const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid order status" });
      }

      // Only vendors can update order status - verify vendor account exists
      const vendor = await storage.getVendorByUserId(userId);
      if (!vendor) {
        return res.status(403).json({ message: "Unauthorized: Only vendors can update order status" });
      }

      // Get order items and verify vendor owns at least one product in this order
      const orderItems = await storage.getOrderItems(orderId);
      if (!orderItems || orderItems.length === 0) {
        return res.status(404).json({ message: "Order not found" });
      }

      let hasVendorProduct = false;
      for (const item of orderItems) {
        const product = await storage.getProduct(item.productId!);
        if (product && product.vendorId === vendor.id) {
          hasVendorProduct = true;
          break;
        }
      }

      if (!hasVendorProduct) {
        return res.status(403).json({ message: "Unauthorized: You don't have products in this order" });
      }

      const updatedOrder = await storage.updateOrderStatus(orderId, status);
      res.json(updatedOrder);
    } catch (error) {
      console.error("Error updating order status:", error);
      res.status(500).json({ message: "Failed to update order status" });
    }
  });

  // Get vendor orders with items
  app.get('/api/vendors/:vendorId/orders', isAuthenticated, async (req, res) => {
    try {
      const { vendorId } = req.params;
      const userId = (req.user as any)?.claims?.sub;

      // Verify user owns this vendor account
      const vendor = await storage.getVendorByUserId(userId);
      if (!vendor || vendor.id !== vendorId) {
        return res.status(403).json({ message: "Unauthorized: You don't own this vendor account" });
      }

      // Get orders for this vendor
      const orders = await storage.getOrdersByVendor(vendorId);
      
      // Get order items for each order
      const ordersWithItems = await Promise.all(
        orders.map(async (order) => {
          const orderItems = await storage.getOrderItems(order.id);
          const items = await Promise.all(
            orderItems.map(async (item) => {
              const product = item.productId ? await storage.getProduct(item.productId) : undefined;
              return {
                ...item,
                productName: product?.name || null,
              };
            }),
          );
          return { ...order, items };
        })
      );

      res.json(ordersWithItems);
    } catch (error) {
      console.error("Error fetching vendor orders:", error);
      res.status(500).json({ message: "Failed to fetch vendor orders" });
    }
  });

  // Cart routes
  app.get('/api/cart', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { teamId } = req.query;
      const cartItems = await storage.getCartItems(userId, teamId as string);
      res.json(cartItems);
    } catch (error) {
      console.error("Error fetching cart:", error);
      res.status(500).json({ message: "Failed to fetch cart" });
    }
  });

  app.post('/api/cart', isAuthenticated, async (req: any, res) => {
    try {
      const cartItemData = insertCartItemSchema.parse({
        ...req.body,
        userId: req.user.claims.sub
      });
      const product = await storage.getProduct(cartItemData.productId!);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      const userVendor = await storage.getVendorByUserId(req.user.claims.sub);
      if (userVendor && product.vendorId === userVendor.id) {
        return res.status(403).json({ message: "You cannot order from your own vendor account" });
      }

      const cartItem = await storage.addToCart(cartItemData);
      res.status(201).json(cartItem);
    } catch (error) {
      console.error("Error adding to cart:", error);
      res.status(500).json({ message: "Failed to add to cart" });
    }
  });

  app.patch('/api/cart/:itemId', isAuthenticated, async (req, res) => {
    try {
      const { itemId } = req.params;
      const { quantity } = req.body;
      const cartItem = await storage.updateCartItem(itemId, quantity);
      res.json(cartItem);
    } catch (error) {
      console.error("Error updating cart item:", error);
      res.status(500).json({ message: "Failed to update cart item" });
    }
  });

  app.delete('/api/cart/:itemId', isAuthenticated, async (req, res) => {
    try {
      const { itemId } = req.params;
      await storage.removeFromCart(itemId);
      res.status(204).send();
    } catch (error) {
      console.error("Error removing from cart:", error);
      res.status(500).json({ message: "Failed to remove from cart" });
    }
  });

  app.delete('/api/cart', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { teamId } = req.query;
      await storage.clearCart(userId, teamId as string);
      res.status(204).send();
    } catch (error) {
      console.error("Error clearing cart:", error);
      res.status(500).json({ message: "Failed to clear cart" });
    }
  });

  // Subscription plans routes
  app.get('/api/subscription-plans', async (req, res) => {
    try {
      console.log('=== SUBSCRIPTION PLANS REQUEST ===');
      console.log('Environment:', process.env.NODE_ENV || 'development');
      console.log('Request from hostname:', req.hostname);
      console.log('User-Agent:', req.get('User-Agent')?.substring(0, 100));
      console.log('User authenticated:', req.isAuthenticated?.() || false);
      console.log('Database URL available:', !!process.env.DATABASE_URL);
      console.log('Request headers:', Object.keys(req.headers));
      console.log('=== END PLANS REQUEST ===');
      
      // Set proper headers for production compatibility
      res.set({
        'Cache-Control': 'public, max-age=300', // 5 minute cache
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      });
      
      const plans = await storage.getAllSubscriptionPlans();
      
      console.log('Plans found:', plans.length);
      plans.forEach(plan => {
        console.log(`Plan: ${plan.name} - $${plan.price} - Active: ${plan.isActive}`);
      });
      
      // Ensure proper JSON structure for production
      const safeResponse = {
        success: true,
        data: plans,
        count: plans.length,
        timestamp: new Date().toISOString()
      };
      
      console.log('Sending response with structure:', Object.keys(safeResponse));
      res.status(200).json(plans); // Send just the plans array as expected by frontend
    } catch (error) {
      console.error("Error fetching subscription plans:", error);
      console.error("Error stack:", error instanceof Error ? error.stack : 'No stack trace');
      
      res.status(500).json({ 
        success: false,
        message: "Failed to fetch subscription plans",
        error: process.env.NODE_ENV === 'development' ? (error instanceof Error ? error.message : String(error)) : 'Internal server error'
      });
    }
  });

  app.post('/api/subscription-plans', isAuthenticated, requireAdmin, async (req, res) => {
    try {
      const planData = insertSubscriptionPlanSchema.parse(req.body);
      const plan = await storage.createSubscriptionPlan(planData);
      res.status(201).json(plan);
    } catch (error) {
      console.error("Error creating subscription plan:", error);
      res.status(500).json({ message: "Failed to create subscription plan" });
    }
  });

  // Vendor subscription routes
  app.get('/api/vendor-subscription/:vendorId', isAuthenticated, async (req, res) => {
    try {
      console.log('=== VENDOR SUBSCRIPTION REQUEST ===');
      console.log('Environment:', process.env.NODE_ENV || 'development');
      console.log('Request from hostname:', req.hostname);
      console.log('Vendor ID:', req.params.vendorId);
      console.log('User authenticated:', req.isAuthenticated?.() || false);
      console.log('User ID:', (req.user as any)?.claims?.sub);
      console.log('=== END VENDOR SUBSCRIPTION REQUEST ===');
      
      const { vendorId } = req.params;
      const subscription = await storage.getVendorSubscription(vendorId);
      
      console.log('Subscription found:', !!subscription);
      if (subscription) {
        console.log('Subscription details:', {
          id: subscription.id,
          planId: subscription.planId,
          status: subscription.status,
          stripeSubscriptionId: subscription.stripeSubscriptionId
        });
      }
      
      if (!subscription) {
        console.log('No subscription found for vendor:', vendorId);
        return res.json(null);
      }

      // Include plan details
      const plan = subscription.planId ? await storage.getSubscriptionPlan(subscription.planId) : null;
      console.log('Plan details found:', !!plan);
      
      const result = {
        ...subscription,
        plan
      };

      res.json(result);
    } catch (error) {
      console.error("Error fetching vendor subscription:", error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        vendorId: req.params.vendorId
      });
      res.status(500).json({ message: "Failed to fetch vendor subscription" });
    }
  });

  // Stripe subscription routes
  app.post('/api/create-subscription', isAuthenticated, async (req: any, res) => {
    try {
      console.log('=== CREATE SUBSCRIPTION DEBUG ===');
      console.log('Environment:', process.env.NODE_ENV);
      console.log('Request body:', req.body);
      console.log('User:', req.user?.claims?.sub);
      console.log('Session ID:', req.sessionID);
      console.log('=== END SUBSCRIPTION DEBUG ===');
      
      const { planId, vendorId } = req.body;
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.email) {
        return res.status(400).json({ message: "User email required" });
      }

      const plan = await storage.getSubscriptionPlan(planId);
      if (!plan) {
        console.error(`Subscription plan not found: ${planId}`);
        console.error('Available plans:');
        const allPlans = await storage.getAllSubscriptionPlans();
        allPlans.forEach(p => console.error(`- ${p.id}: ${p.name}`));
        return res.status(404).json({ message: "Subscription plan not found" });
      }

      // Check if vendor already has active subscription
      const existingSubscription = await storage.getVendorSubscription(vendorId);
      if (existingSubscription && existingSubscription.status === 'active') {
        return res.status(400).json({ message: "Vendor already has an active subscription" });
      }

      // Clean up any incomplete/pending subscriptions for this vendor before creating new one
      if (existingSubscription && ['incomplete', 'pending'].includes(existingSubscription.status)) {
        console.log(`Cleaning up incomplete subscription for vendor ${vendorId}, status: ${existingSubscription.status}`);
        await storage.deleteVendorSubscription(existingSubscription.id);
      }

      // Create or retrieve Stripe customer
      let customerId = existingSubscription?.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email,
          metadata: { vendorId, userId }
        });
        customerId = customer.id;
      }

      // For Basic plan (free), activate immediately without payment
      if (Number(plan.price) === 0 || plan.name.toLowerCase() === 'basic') {
        const vendorSubscription = await storage.createVendorSubscription({
          vendorId,
          planId,
          stripeCustomerId: customerId,
          stripeSubscriptionId: `sub_basic_${Date.now()}`,
          status: 'active',
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        });

        return res.json({
          subscription: vendorSubscription,
          success: true,
          message: "Basic plan activated successfully"
        });
      }

      // Check if customer has existing payment methods
      const paymentMethods = await stripe.paymentMethods.list({
        customer: customerId,
        type: 'card',
      });

      // For paid plans, create Stripe subscription with payment intent
      const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [{ price: plan.stripePriceId || undefined }],
        payment_behavior: 'default_incomplete',
        payment_settings: {
          save_default_payment_method: 'on_subscription',
          payment_method_types: ['card'],
        },
        expand: ['latest_invoice.payment_intent'],
        collection_method: 'charge_automatically',
      });

      // Store subscription in database with proper date handling
      console.log('Subscription object:', subscription);
      console.log('Period start:', (subscription as any).current_period_start);
      console.log('Period end:', (subscription as any).current_period_end);
      
      const periodStart = (subscription as any).current_period_start 
        ? new Date((subscription as any).current_period_start * 1000)
        : new Date();
      const periodEnd = (subscription as any).current_period_end 
        ? new Date((subscription as any).current_period_end * 1000)
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

      console.log('Parsed dates - Start:', periodStart, 'End:', periodEnd);

      const vendorSubscription = await storage.createVendorSubscription({
        vendorId,
        planId,
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscription.id,
        status: (subscription as any).status,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      });

      // Extract client secret from the payment intent
      const latestInvoice = (subscription as any).latest_invoice;
      const paymentIntent = latestInvoice?.payment_intent;
      let clientSecret = paymentIntent?.client_secret;

      console.log('Latest invoice:', latestInvoice?.id);
      console.log('Payment intent:', paymentIntent?.id);
      console.log('Client secret available:', !!clientSecret);

      // If no payment intent was created, create a setup intent for future payments
      if (!clientSecret && Number(plan.price) > 0) {
        console.log('No payment intent found, creating setup intent...');
        const setupIntent = await stripe.setupIntents.create({
          customer: customerId,
          payment_method_types: ['card'],
          usage: 'off_session',
        });
        clientSecret = setupIntent.client_secret;
        console.log('Setup intent created:', setupIntent.id);
        console.log('Setup intent client secret available:', !!clientSecret);
      }

      if (!clientSecret) {
        console.error('Failed to create payment setup - no client secret available');
        return res.status(500).json({ 
          message: "Payment setup failed. Please try again or contact support." 
        });
      }

      res.json({
        subscriptionId: subscription.id,
        clientSecret: clientSecret,
        subscription: vendorSubscription,
        hasExistingPaymentMethods: paymentMethods.data.length > 0,
        requiresPayment: !!paymentIntent,
        setupOnly: !paymentIntent
      });
    } catch (error) {
      console.error("Error creating subscription:", error);
      res.status(500).json({ message: "Failed to create subscription" });
    }
  });

  app.post('/api/cancel-subscription', isAuthenticated, async (req, res) => {
    try {
      const { vendorId } = req.body;
      
      const subscription = await storage.getVendorSubscription(vendorId);
      if (!subscription) {
        return res.status(404).json({ message: "Subscription not found" });
      }

      // Cancel in Stripe
      if (subscription.stripeSubscriptionId) {
        await stripe.subscriptions.cancel(subscription.stripeSubscriptionId);
      }

      // Update in database
      const canceledSubscription = await storage.cancelVendorSubscription(vendorId);
      res.json(canceledSubscription);
    } catch (error) {
      console.error("Error canceling subscription:", error);
      res.status(500).json({ message: "Failed to cancel subscription" });
    }
  });

  // Fee structure routes
  app.get("/api/fee-structure", async (req, res) => {
    try {
      const fees = await storage.getFeeStructure();
      res.json(fees);
    } catch (error) {
      console.error("Error fetching fee structure:", error);
      res.status(500).json({ message: "Failed to fetch fee structure" });
    }
  });

  app.post("/api/fee-structure", isAuthenticated, requireAdmin, async (req, res) => {
    try {
      const feeData = insertFeeStructureSchema.parse(req.body);
      const fee = await storage.createFeeStructure(feeData);
      res.json(fee);
    } catch (error) {
      console.error("Error creating fee structure:", error);
      res.status(500).json({ message: "Failed to create fee structure" });
    }
  });

  app.put("/api/fee-structure/:id", isAuthenticated, requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const feeData = insertFeeStructureSchema.parse(req.body);
      const fee = await storage.updateFeeStructure(id, feeData);
      res.json(fee);
    } catch (error) {
      console.error("Error updating fee structure:", error);
      res.status(500).json({ message: "Failed to update fee structure" });
    }
  });

  app.delete("/api/fee-structure/:id", isAuthenticated, requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteFeeStructure(id);
      res.json({ message: "Fee structure deleted successfully" });
    } catch (error) {
      console.error("Error deleting fee structure:", error);
      res.status(500).json({ message: "Failed to delete fee structure" });
    }
  });

  // Calculate fees for an order
  app.post("/api/calculate-fees", async (req, res) => {
    try {
      const { orderAmount, vendorId, subscriptionTier, payoutMethod } = req.body;
      const fees = await storage.calculateOrderFees(orderAmount, vendorId, subscriptionTier, payoutMethod);
      res.json(fees);
    } catch (error) {
      console.error("Error calculating fees:", error);
      res.status(500).json({ message: "Failed to calculate fees" });
    }
  });

  // Object storage routes for image uploads
  app.post("/api/objects/upload", isAuthenticated, async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  app.get("/objects/:objectPath(*)", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error accessing object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.put("/api/product-images", isAuthenticated, async (req, res) => {
    if (!req.body.imageURL) {
      return res.status(400).json({ error: "imageURL is required" });
    }

    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = objectStorageService.normalizeObjectEntityPath(
        req.body.imageURL,
      );

      res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting product image:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Stripe payment route for one-time payments
  app.post("/api/create-payment-intent", async (req, res) => {
    try {
      const { shipping, teamId, teamName } = req.body;
      const userId = (req.user as any)?.claims?.sub;

      if (!userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // Get cart items from server (never trust client-supplied amount)
      let cartItems;
      if (teamId) {
        // Verify user is a member of the team
        const team = await storage.getTeam(teamId);
        if (!team) {
          return res.status(404).json({ message: "Team not found" });
        }
        
        const teamMembers = await storage.getTeamMembers(teamId);
        const isMember = teamMembers.some((member: any) => member.userId === userId) || team.ownerId === userId;
        if (!isMember) {
          return res.status(403).json({ message: "Access denied: not a team member" });
        }

        cartItems = await storage.getCartItems(userId, teamId);
      } else {
        cartItems = await storage.getCartItems(userId);
      }

      if (!cartItems || cartItems.length === 0) {
        return res.status(400).json({ message: "Cart is empty" });
      }

      const userVendor = await storage.getVendorByUserId(userId);
      const hasOwnProduct = userVendor && cartItems.some((item) => {
        const product = item.product || item;
        return product.vendorId === userVendor.id || product.vendor?.vendorId === userVendor.id;
      });
      if (hasOwnProduct) {
        return res.status(403).json({ message: "You cannot order from your own vendor account" });
      }

      // Calculate total from server data (secure)
      const total = cartItems.reduce((sum, item) => {
        const product = item.product || item;
        return sum + (parseFloat(product.price || '0') * (item.quantity || 1));
      }, 0);

      if (total <= 0) {
        return res.status(400).json({ message: "Invalid cart total" });
      }

      // Create metadata (strings only for Stripe)
      const metadata: Record<string, string> = {
        userId: userId,
        cartItemsCount: String(cartItems.length),
        customerEmail: shipping?.email || (req.user as any)?.claims?.email || '',
        orderType: teamId ? 'team' : 'individual',
      };

      // Add team information to metadata if it's a team order
      if (teamId) {
        metadata.teamId = String(teamId);
        metadata.teamName = String(teamName || '');
        metadata.cartItemsJson = JSON.stringify(cartItems.map(item => ({
          id: item.id,
          productId: item.productId,
          quantity: item.quantity,
        })));
      }

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(total * 100), // Convert to cents
        currency: "usd",
        metadata,
        shipping: shipping ? {
          name: `${shipping.firstName} ${shipping.lastName}`,
          address: {
            line1: shipping.address,
            city: shipping.city,
            state: shipping.state,
            postal_code: shipping.zipCode,
            country: shipping.country || 'US',
          },
        } : undefined,
      });

      res.json({ 
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id 
      });
    } catch (error: any) {
      console.error("Stripe error:", error);
      res.status(500).json({ 
        message: "Error creating payment intent: " + error.message 
      });
    }
  });

  // Complete payment and create order
  app.post("/api/payment/complete", async (req, res) => {
    try {
      const { paymentIntentId, shipping, teamId } = req.body;
      const userId = (req.user as any)?.claims?.sub;

      if (!userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      if (!paymentIntentId) {
        return res.status(400).json({ message: "Payment intent ID is required" });
      }

      // Check if order already exists for this payment (idempotency)
      const existingOrders = await storage.getOrdersByUser(userId);
      const existingOrder = existingOrders.find((order: any) => order.paymentIntentId === paymentIntentId);
      if (existingOrder) {
        console.log("Order already exists for payment intent:", paymentIntentId);
        return res.json({ orderId: existingOrder.id, message: "Order already created" });
      }

      // Verify payment with Stripe
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      if (paymentIntent.status !== 'succeeded') {
        return res.status(400).json({ message: "Payment not completed" });
      }

      // Get cart items
      let cartItems;
      if (teamId) {
        // Verify user is a member of the team
        const team = await storage.getTeam(teamId);
        if (!team) {
          return res.status(404).json({ message: "Team not found" });
        }
        
        const teamMembers = await storage.getTeamMembers(teamId);
        const isMember = teamMembers.some((member: any) => member.userId === userId) || team.ownerId === userId;
        if (!isMember) {
          return res.status(403).json({ message: "Access denied: not a team member" });
        }

        cartItems = await storage.getCartItems(userId, teamId);
      } else {
        cartItems = await storage.getCartItems(userId);
      }

      if (!cartItems || cartItems.length === 0) {
        return res.status(400).json({ message: "Cart is empty" });
      }

      const userVendor = await storage.getVendorByUserId(userId);
      const hasOwnProduct = userVendor && cartItems.some((item) => {
        const product = item.product || item;
        return product.vendorId === userVendor.id || product.vendor?.vendorId === userVendor.id;
      });
      if (hasOwnProduct) {
        return res.status(403).json({ message: "You cannot order from your own vendor account" });
      }

      // Calculate total
      const total = cartItems.reduce((sum, item) => {
        const product = item.product || item;
        return sum + (parseFloat(product.price || '0') * (item.quantity || 1));
      }, 0);

      // Get vendor ID from first cart item (assume single vendor for now)
      const vendorId = cartItems[0].product?.vendorId || cartItems[0].product?.vendor?.vendorId;

      // Create order
      const orderData = {
        userId,
        vendorId: vendorId || null,
        teamId: teamId || null,
        paymentIntentId,
        status: 'confirmed',
        totalAmount: total.toFixed(2),
        deliveryType: 'delivery',
        shippingFirstName: shipping?.firstName,
        shippingLastName: shipping?.lastName,
        shippingEmail: shipping?.email,
        shippingPhone: shipping?.phone,
        shippingAddress: shipping?.address,
        shippingCity: shipping?.city,
        shippingState: shipping?.state,
        shippingZipCode: shipping?.zipCode,
        shippingCountry: shipping?.country,
        deliveryAddress: `${shipping?.address}, ${shipping?.city}, ${shipping?.state} ${shipping?.zipCode}, ${shipping?.country}`,
        notes: shipping?.deliveryInstructions,
      };

      const order = await storage.createOrder(orderData);

      // Create order items
      for (const cartItem of cartItems) {
        const product = cartItem.product || cartItem;
        await storage.addOrderItem({
          orderId: order.id,
          productId: cartItem.productId,
          quantity: cartItem.quantity,
          unitPrice: product.price,
          totalPrice: (parseFloat(product.price || '0') * cartItem.quantity).toFixed(2),
        });
      }

      // Clear cart
      await storage.clearCart(userId, teamId);

      // Send order confirmation email to customer
      try {
        const user = await storage.getUser(userId);
        const orderItems = await storage.getOrderItems(order.id);
        
        // Enrich order items with product names
        const itemsWithNames = await Promise.all(
          orderItems.map(async (item) => {
            const product = await storage.getProduct(item.productId!);
            return {
              ...item,
              productName: product?.name || 'Product',
              name: product?.name || 'Product'
            };
          })
        );
        
        if (user?.email) {
          await emailService.sendOrderConfirmationEmail(user.email, {
            id: order.id,
            total: order.totalAmount,
            status: order.status,
            items: itemsWithNames,
            shipping: {
              firstName: shipping?.firstName,
              lastName: shipping?.lastName,
              address: shipping?.address,
              city: shipping?.city,
              state: shipping?.state,
              zipCode: shipping?.zipCode,
              country: shipping?.country
            }
          });
        }
      } catch (emailError) {
        console.error("Failed to send order confirmation email:", emailError);
        // Don't fail the order creation if email fails
      }

      // Send vendor notification emails for each vendor involved in the order
      try {
        const orderItems = await storage.getOrderItems(order.id);
        const vendorOrders = new Map();
        
        for (const item of orderItems) {
          const product = await storage.getProduct(item.productId!);
          if (product && product.vendorId) {
            if (!vendorOrders.has(product.vendorId)) {
              vendorOrders.set(product.vendorId, []);
            }
            vendorOrders.get(product.vendorId).push({
              productName: product.name,
              name: product.name,
              quantity: item.quantity,
              totalPrice: item.totalPrice,
              unitPrice: item.unitPrice
            });
          }
        }

        const user = await storage.getUser(userId);
        for (const [vendorId, items] of Array.from(vendorOrders.entries())) {
          const vendor = await storage.getVendor(vendorId);
          if (vendor?.email) {
            await emailService.sendVendorOrderNotificationEmail(
              vendor.email,
              {
                id: order.id,
                total: order.totalAmount,
                status: order.status,
                items,
                customer: {
                  name: user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Customer',
                  email: user?.email || 'N/A'
                },
                shipping: {
                  firstName: shipping?.firstName,
                  lastName: shipping?.lastName,
                  address: shipping?.address,
                  city: shipping?.city,
                  state: shipping?.state,
                  zipCode: shipping?.zipCode,
                  country: shipping?.country
                }
              }
            );
          }
        }
      } catch (vendorEmailError) {
        console.error("Failed to send vendor notification emails:", vendorEmailError);
        // Don't fail the order creation if vendor emails fail
      }

      console.log("Order created successfully:", order.id);
      res.json({ orderId: order.id, message: "Order created successfully" });
    } catch (error: any) {
      console.error("Payment completion error:", error);
      res.status(500).json({ 
        message: "Error completing payment: " + error.message 
      });
    }
  });

  const httpServer = createServer(app);

  // Setup WebSocket server for live chat
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Store active connections
  const chatConnections = new Map<string, { 
    ws: WebSocket, 
    userId: string, 
    userName: string, 
    type: string 
  }>();

  wss.on('connection', (ws: WebSocket) => {
    console.log('New WebSocket connection');

    ws.on('message', async (message: Buffer) => {
      try {
        const data = JSON.parse(message.toString());
        
        switch (data.type) {
          case 'join':
            // Register user connection
            const connectionId = `${data.userId}-${Date.now()}`;
            chatConnections.set(connectionId, {
              ws,
              userId: data.userId,
              userName: data.userName,
              type: data.recipientType || 'customer'
            });

            // Notify user they've joined
            ws.send(JSON.stringify({
              type: 'user_joined',
              recipientName: data.recipientType === 'support' ? 'Support Team' : 'Vendor'
            }));

            // Store connection ID for this websocket
            (ws as any).connectionId = connectionId;
            break;

          case 'message':
            // Broadcast message to relevant participants
            const messageId = Date.now().toString();
            const messageData = {
              type: 'message',
              id: messageId,
              senderId: data.senderId,
              senderName: data.senderName,
              senderType: data.senderType,
              message: data.message,
              timestamp: data.timestamp
            };

            // Send to all connections (in a real app, you'd filter by chat room)
            chatConnections.forEach((connection) => {
              if (connection.ws.readyState === WebSocket.OPEN) {
                connection.ws.send(JSON.stringify(messageData));
              }
            });
            break;

          case 'typing':
            // Broadcast typing indicator
            const typingData = {
              type: 'typing',
              senderId: data.senderId,
              isTyping: data.isTyping
            };

            chatConnections.forEach((connection) => {
              if (connection.ws.readyState === WebSocket.OPEN && connection.userId !== data.senderId) {
                connection.ws.send(JSON.stringify(typingData));
              }
            });
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Failed to process message'
        }));
      }
    });

    ws.on('close', () => {
      // Remove connection when client disconnects
      const connectionId = (ws as any).connectionId;
      if (connectionId) {
        chatConnections.delete(connectionId);
      }
      console.log('WebSocket connection closed');
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });

  return httpServer;
}
