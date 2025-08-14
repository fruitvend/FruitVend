import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, requireAdmin, requireVendor, requireCustomer } from "./replitAuth";
import { sendVendorWelcomeEmail, sendOrderConfirmationEmail, sendVendorOrderNotificationEmail } from "./emailService";
import {
  ObjectStorageService,
  ObjectNotFoundError,
} from "./objectStorage";
import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-07-30.basil",
});
import { 
  insertVendorSchema,
  insertCategorySchema,
  insertProductSchema,
  insertTeamSchema,
  insertTeamMembershipSchema,
  insertOrderSchema,
  insertOrderItemSchema,
  insertCartItemSchema,
  insertSubscriptionPlanSchema,
  insertVendorSubscriptionSchema,
  insertFeeStructureSchema
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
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
      res.json(user);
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
      
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  app.post('/api/auth/change-password', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { currentPassword, newPassword } = req.body;
      
      // For OAuth users, password changes aren't supported directly
      // This would typically require provider-specific handling
      res.status(501).json({ 
        message: "Password changes are managed through your authentication provider (Replit). Please update your password in your Replit account settings." 
      });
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

  // Location API routes
  app.post('/api/locations/autocomplete', async (req, res) => {
    try {
      const { input } = req.body;
      
      if (!input || input.length < 2) {
        return res.json({ predictions: [] });
      }

      // Use Google Places API for location autocomplete
      const googleApiKey = process.env.GOOGLE_MAPS_API_KEY;
      
      if (!googleApiKey) {
        console.error('Google Maps API key not found');
        return res.status(500).json({ message: 'Location service unavailable - API key missing' });
      }

      // Use Google Places API with broader search parameters
      const googleUrl = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}&key=${googleApiKey}&types=(cities)&language=en`;
      
      console.log('Google Places API request:', googleUrl.replace(googleApiKey, 'API_KEY_HIDDEN'));
      
      const response = await fetch(googleUrl);
      const data = await response.json();
      
      console.log('Google Places API response status:', data.status);
      console.log('Google Places API predictions count:', data.predictions?.length || 0);
      
      if (data.status === 'OK') {
        res.json({ predictions: data.predictions || [] });
      } else {
        console.error('Google Places API error:', data.status, data.error_message);
        res.status(500).json({ 
          message: `Location service error: ${data.error_message || data.status}`,
          status: data.status 
        });
      }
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

  app.post('/api/vendors', isAuthenticated, async (req: any, res) => {
    try {
      const { paymentIntentId, ...vendorFormData } = req.body;
      
      // Check if registration should be free
      const stats = await storage.getRegistrationStats();
      const freeUsed = stats.freeRegistrationsUsed || 0;
      const freeLimit = stats.freeRegistrationLimit || 132;
      const isFreeRegistration = freeUsed < freeLimit;
      
      // If payment is required, verify the payment intent
      if (!isFreeRegistration) {
        if (!paymentIntentId) {
          return res.status(400).json({ message: "Payment required for vendor registration" });
        }
        
        // Verify the payment intent was successful
        try {
          const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
          if (paymentIntent.status !== 'succeeded') {
            return res.status(400).json({ message: "Payment not completed successfully" });
          }
        } catch (stripeError) {
          console.error("Error verifying payment:", stripeError);
          return res.status(400).json({ message: "Invalid payment verification" });
        }
      }

      const vendorData = insertVendorSchema.parse({
        ...vendorFormData,
        userId: req.user.claims.sub
      });
      
      // Create vendor with registration tracking
      const vendor = await storage.createVendorWithRegistration(
        vendorData, 
        isFreeRegistration, 
        paymentIntentId
      );
      
      // Send welcome email to new vendor
      try {
        const user = await storage.getUser(req.user.claims.sub);
        if (user?.email && vendor.businessName) {
          await sendVendorWelcomeEmail(user.email, vendor.businessName);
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
      const { vendorId, categoryId, featured, isFeatured, q, location, radius } = req.query;
      
      let products;
      
      // Handle search functionality (including category filtering)
      if (q || location || categoryId) {
        products = await storage.searchProducts({
          query: q as string,
          location: location as string,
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
      
      res.json(orders);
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
          await sendOrderConfirmationEmail(user.email, user.firstName || 'Customer', {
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
            await sendVendorOrderNotificationEmail(
              vendor.email,
              vendor.businessName || 'Vendor',
              {
                id: order.id,
                total: order.totalAmount,
                status: order.status
              },
              {
                name: user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Customer',
                email: user?.email || 'N/A'
              },
              items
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
      const order = await storage.updateOrderStatus(orderId, status);
      res.json(order);
    } catch (error) {
      console.error("Error updating order status:", error);
      res.status(500).json({ message: "Failed to update order status" });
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
      const plans = await storage.getAllSubscriptionPlans();
      res.json(plans);
    } catch (error) {
      console.error("Error fetching subscription plans:", error);
      res.status(500).json({ message: "Failed to fetch subscription plans" });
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
      const { vendorId } = req.params;
      const subscription = await storage.getVendorSubscription(vendorId);
      res.json(subscription);
    } catch (error) {
      console.error("Error fetching vendor subscription:", error);
      res.status(500).json({ message: "Failed to fetch vendor subscription" });
    }
  });

  // Stripe subscription routes
  app.post('/api/create-subscription', isAuthenticated, async (req: any, res) => {
    try {
      const { planId, vendorId } = req.body;
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.email) {
        return res.status(400).json({ message: "User email required" });
      }

      const plan = await storage.getSubscriptionPlan(planId);
      if (!plan) {
        return res.status(404).json({ message: "Subscription plan not found" });
      }

      // Check if vendor already has active subscription
      const existingSubscription = await storage.getVendorSubscription(vendorId);
      if (existingSubscription && existingSubscription.status === 'active') {
        return res.status(400).json({ message: "Vendor already has an active subscription" });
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

      // Create Stripe subscription
      const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [{ price: plan.stripePriceId || undefined }],
        payment_behavior: 'default_incomplete',
        expand: ['latest_invoice.payment_intent'],
      });

      // Store subscription in database
      const vendorSubscription = await storage.createVendorSubscription({
        vendorId,
        planId,
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscription.id,
        status: subscription.status,
        currentPeriodStart: new Date((subscription as any).current_period_start * 1000),
        currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
      });

      res.json({
        subscriptionId: subscription.id,
        clientSecret: (subscription.latest_invoice as any)?.payment_intent?.client_secret,
        subscription: vendorSubscription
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
      const { orderAmount, vendorId, subscriptionTier } = req.body;
      const fees = await storage.calculateOrderFees(orderAmount, vendorId, subscriptionTier);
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

  // Vendor registration stats routes
  app.get("/api/vendor-registration-stats", async (req, res) => {
    try {
      const stats = await storage.getRegistrationStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching registration stats:", error);
      res.status(500).json({ message: "Failed to fetch registration stats" });
    }
  });

  // Check if registration should be free
  app.get("/api/vendor-registration-check", async (req, res) => {
    try {
      const stats = await storage.getRegistrationStats();
      const freeUsed = stats.freeRegistrationsUsed || 0;
      const freeLimit = stats.freeRegistrationLimit || 132;
      const totalRegs = stats.totalRegistrations || 0;
      const isFreeRegistration = freeUsed < freeLimit;
      const remainingFreeSlots = Math.max(0, freeLimit - freeUsed);
      
      res.json({
        isFreeRegistration,
        remainingFreeSlots,
        registrationFee: stats.registrationFee || "1.32",
        registrationNumber: totalRegs + 1
      });
    } catch (error) {
      console.error("Error checking registration status:", error);
      res.status(500).json({ message: "Failed to check registration status" });
    }
  });

  // Create payment intent for vendor registration fee
  app.post("/api/create-vendor-registration-payment-intent", isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getRegistrationStats();
      const freeUsed = stats.freeRegistrationsUsed || 0;
      const freeLimit = stats.freeRegistrationLimit || 132;
      const totalRegs = stats.totalRegistrations || 0;
      const isFreeRegistration = freeUsed < freeLimit;
      
      if (isFreeRegistration) {
        return res.status(400).json({ message: "Registration is currently free, no payment required" });
      }

      const amount = parseFloat(stats.registrationFee || "1.32");
      const userId = (req.user as any)?.claims?.sub;
      const userEmail = (req.user as any)?.claims?.email;

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: "usd",
        metadata: {
          userId: userId || 'unknown',
          userEmail: userEmail || '',
          type: 'vendor_registration',
          registrationNumber: (totalRegs + 1).toString(),
        },
      });

      res.json({ 
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        amount: amount
      });
    } catch (error: any) {
      console.error("Stripe error:", error);
      res.status(500).json({ 
        message: "Error creating payment intent: " + error.message 
      });
    }
  });

  // Stripe payment route for one-time payments
  app.post("/api/create-payment-intent", async (req, res) => {
    try {
      const { amount, shipping, cartItems } = req.body;
      
      if (!amount || amount <= 0) {
        return res.status(400).json({ message: "Invalid amount" });
      }

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: "usd",
        metadata: {
          userId: (req.user as any)?.claims?.sub || 'unknown',
          cartItemsCount: cartItems?.length || 0,
          customerEmail: shipping?.email || (req.user as any)?.claims?.email || '',
        },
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
