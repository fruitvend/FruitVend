import {
  users,
  vendors,
  categories,
  products,
  teams,
  teamMemberships,
  orders,
  orderItems,
  reviews,
  cartItems,
  subscriptionPlans,
  vendorSubscriptions,
  feeStructure,
  emailVerificationTokens,
  passwordResetTokens,
  type User,
  type UpsertUser,
  type Vendor,
  type InsertVendor,
  type Category,
  type InsertCategory,
  type Product,
  type InsertProduct,
  type Team,
  type InsertTeam,
  type TeamMembership,
  type InsertTeamMembership,
  type Order,
  type InsertOrder,
  type OrderItem,
  type InsertOrderItem,
  type Review,
  type InsertReview,
  type CartItem,
  type InsertCartItem,
  type SubscriptionPlan,
  type InsertSubscriptionPlan,
  type VendorSubscription,
  type InsertVendorSubscription,
  type FeeStructure,
  type InsertFeeStructure,
  type EmailVerificationToken,
  type InsertEmailVerificationToken,
  type PasswordResetToken,
  type InsertPasswordResetToken,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, like, or, isNotNull } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: Omit<UpsertUser, 'id'>): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, userData: Partial<User>): Promise<User>;
  deleteUser(id: string): Promise<void>;
  
  // Email verification operations
  createEmailVerificationToken(data: InsertEmailVerificationToken): Promise<EmailVerificationToken>;
  getEmailVerificationToken(token: string): Promise<EmailVerificationToken | undefined>;
  markEmailAsVerified(userId: string): Promise<User>;
  deleteEmailVerificationToken(tokenId: string): Promise<void>;
  
  // Vendor operations
  createVendor(vendor: InsertVendor): Promise<Vendor>;
  getVendor(id: string): Promise<Vendor | undefined>;
  getVendorByUserId(userId: string): Promise<Vendor | undefined>;
  getVendorsByLocation(latitude: number, longitude: number, radius: number): Promise<Vendor[]>;
  getAllVendors(): Promise<Vendor[]>;
  updateVendor(id: string, vendor: Partial<InsertVendor>): Promise<Vendor>;
  
  // Category operations
  createCategory(category: InsertCategory): Promise<Category>;
  getAllCategories(): Promise<Category[]>;
  getCategoriesWithProductCount(): Promise<(Category & { productCount: number })[]>;
  
  // Product operations
  createProduct(product: InsertProduct): Promise<Product>;
  getProduct(id: string): Promise<Product | undefined>;
  getProductsByVendor(vendorId: string): Promise<Product[]>;
  getProductsByCategory(categoryId: string): Promise<Product[]>;
  getFeaturedProducts(): Promise<Product[]>;
  updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  searchProducts(params: { query?: string; location?: string; lat?: number; lng?: number; radius?: number; categoryId?: string }): Promise<any[]>;
  getVendorStatistics(vendorId: string): Promise<{ totalOrders: number; revenue: number; totalProducts: number; rating: number }>;

  // Review operations
  createReview(review: InsertReview): Promise<Review>;
  getReviewByOrderAndUser(orderId: string, userId: string): Promise<Review | undefined>;
  getReviewsByVendor(vendorId: string): Promise<Review[]>;
  
  // Team operations
  createTeam(team: InsertTeam): Promise<Team>;
  getTeam(id: string): Promise<Team | undefined>;
  getTeamsByUser(userId: string): Promise<Team[]>;
  updateTeam(id: string, team: Partial<InsertTeam>): Promise<Team>;
  
  // Team membership operations
  addTeamMember(membership: InsertTeamMembership): Promise<TeamMembership>;
  getTeamMembers(teamId: string): Promise<TeamMembership[]>;
  removeTeamMember(teamId: string, userId: string): Promise<void>;
  
  // Order operations
  createOrder(order: InsertOrder): Promise<Order>;
  getOrder(id: string): Promise<Order | undefined>;
  getOrdersByUser(userId: string): Promise<Order[]>;
  getOrdersByVendor(vendorId: string): Promise<Order[]>;
  getOrdersByTeam(teamId: string): Promise<Order[]>;
  updateOrderStatus(id: string, status: string): Promise<Order>;
  
  // Order item operations
  addOrderItem(orderItem: InsertOrderItem): Promise<OrderItem>;
  getOrderItems(orderId: string): Promise<OrderItem[]>;
  
  // Cart operations
  addToCart(cartItem: InsertCartItem): Promise<CartItem>;
  getCartItems(userId: string, teamId?: string): Promise<any[]>;
  updateCartItem(id: string, quantity: number): Promise<CartItem>;
  removeFromCart(id: string): Promise<void>;
  clearCart(userId: string, teamId?: string): Promise<void>;
  
  // Subscription plan operations
  createSubscriptionPlan(plan: InsertSubscriptionPlan): Promise<SubscriptionPlan>;
  getAllSubscriptionPlans(): Promise<SubscriptionPlan[]>;
  getSubscriptionPlan(id: string): Promise<SubscriptionPlan | undefined>;
  updateSubscriptionPlan(id: string, plan: Partial<InsertSubscriptionPlan>): Promise<SubscriptionPlan>;
  
  // Vendor subscription operations
  createVendorSubscription(subscription: InsertVendorSubscription): Promise<VendorSubscription>;
  getVendorSubscription(vendorId: string): Promise<VendorSubscription | undefined>;
  updateVendorSubscription(id: string, subscription: Partial<InsertVendorSubscription>): Promise<VendorSubscription>;
  cancelVendorSubscription(vendorId: string): Promise<VendorSubscription>;
  deleteVendorSubscription(id: string): Promise<void>;
  
  // Fee structure operations
  createFeeStructure(fee: InsertFeeStructure): Promise<FeeStructure>;
  getFeeStructure(): Promise<FeeStructure[]>;
  updateFeeStructure(id: string, fee: Partial<InsertFeeStructure>): Promise<FeeStructure>;
  deleteFeeStructure(id: string): Promise<void>;
  calculateOrderFees(orderAmount: number, vendorId: string, subscriptionTier?: string, payoutMethod?: string): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: Omit<UpsertUser, 'id'>): Promise<User> {
    // Set role based on email - admin for specific email, otherwise customer by default
    const role = userData.email === "fruitvend123@gmail.com" ? "admin" : "customer";
    
    // Generate a unique ID for the user
    const userId = randomUUID();
    
    // Hash password if provided
    let passwordHash = undefined;
    if ('passwordHash' in userData && userData.passwordHash) {
      const bcrypt = await import('bcrypt');
      passwordHash = await bcrypt.hash(userData.passwordHash as string, 12);
    }
    
    const [user] = await db
      .insert(users)
      .values({ 
        ...userData, 
        id: userId,
        role, 
        emailVerified: userData.emailVerified || false,
        passwordHash,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    // Set role based on email - admin for specific email, otherwise customer by default
    const role = userData.email === "fruitvend123@gmail.com" ? "admin" : "customer";
    
    const [user] = await db
      .insert(users)
      .values({ ...userData, role, emailVerified: false })
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          role,
          updatedAt: new Date(),
          // Don't overwrite emailVerified status on updates
        },
      })
      .returning();
    return user;
  }

  async updateUser(id: string, userData: Partial<User>): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({
        ...userData,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    
    if (!updatedUser) {
      throw new Error("User not found");
    }
    
    return updatedUser;
  }

  async deleteUser(id: string): Promise<void> {
    // --- Vendor cleanup (must happen before deleting the user) ---
    const vendor = await this.getVendorByUserId(id);
    if (vendor) {
      // 1. For each product this vendor owns, clean up references first
      const vendorProductRows = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.vendorId, vendor.id));

      for (const { id: productId } of vendorProductRows) {
        // Remove this product from any user's cart
        await db.delete(cartItems).where(eq(cartItems.productId, productId));
        // Nullify product reference in order items to preserve order history
        await db.update(orderItems).set({ productId: null }).where(eq(orderItems.productId, productId));
      }

      // 2. Delete all vendor's products
      await db.delete(products).where(eq(products.vendorId, vendor.id));

      // 3. Delete vendor subscription and fee structure
      await db.delete(vendorSubscriptions).where(eq(vendorSubscriptions.vendorId, vendor.id));
      await db.delete(feeStructure).where(eq(feeStructure.vendorId, vendor.id));

      // 4. Nullify vendorId on orders to preserve customers' order history
      await db.update(orders).set({ vendorId: null }).where(eq(orders.vendorId, vendor.id));

      // 5. Delete the vendor record
      await db.delete(vendors).where(eq(vendors.id, vendor.id));
    }

    // --- User cleanup ---
    // Delete user's own cart items
    await db.delete(cartItems).where(eq(cartItems.userId, id));

    // Delete user's own orders
    await db.delete(orders).where(eq(orders.userId, id));

    // Delete user's team memberships
    await db.delete(teamMemberships).where(eq(teamMemberships.userId, id));

    // Delete teams where user is the owner (also clean up memberships first)
    const ownedTeams = await db.select({ id: teams.id }).from(teams).where(eq(teams.ownerId, id));
    for (const { id: teamId } of ownedTeams) {
      await db.delete(teamMemberships).where(eq(teamMemberships.teamId, teamId));
    }
    await db.delete(teams).where(eq(teams.ownerId, id));

    // Delete email verification and password reset tokens
    await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.userId, id));
    await db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, id));

    // Finally delete the user record
    await db.delete(users).where(eq(users.id, id));
  }

  // Vendor operations
  async createVendor(vendor: InsertVendor): Promise<Vendor> {
    const [newVendor] = await db.insert(vendors).values(vendor).returning();
    
    // Update user role to vendor when they register as a vendor
    if (vendor.userId) {
      await db
        .update(users)
        .set({ role: "vendor", updatedAt: new Date() })
        .where(eq(users.id, vendor.userId));
    }
    
    return newVendor;
  }

  async getVendor(id: string): Promise<Vendor | undefined> {
    const [vendor] = await db.select().from(vendors).where(eq(vendors.id, id));
    return vendor;
  }

  async getVendorByUserId(userId: string): Promise<Vendor | undefined> {
    const [vendor] = await db.select().from(vendors).where(eq(vendors.userId, userId));
    return vendor;
  }

  async getVendorsByLocation(latitude: number, longitude: number, radius: number): Promise<Vendor[]> {
    // For now, return all vendors. In production, implement proper geo-search
    return await db.select().from(vendors).where(eq(vendors.isActive, true));
  }

  async getAllVendors(): Promise<Vendor[]> {
    return await db.select().from(vendors).where(eq(vendors.isActive, true));
  }

  async updateVendor(id: string, vendor: Partial<InsertVendor>): Promise<Vendor> {
    const [updatedVendor] = await db
      .update(vendors)
      .set({ ...vendor, updatedAt: new Date() })
      .where(eq(vendors.id, id))
      .returning();
    return updatedVendor;
  }

  // Category operations
  async createCategory(category: InsertCategory): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    return newCategory;
  }

  async getAllCategories(): Promise<Category[]> {
    try {
      const result = await db.select().from(categories);
      if (process.env.NODE_ENV === 'development' && result.length === 0) {
        console.log("[STORAGE] getAllCategories - WARNING: No categories found in database");
      }
      return result;
    } catch (error) {
      console.error("[STORAGE] getAllCategories - Error:", error);
      throw error;
    }
  }

  async getCategoriesWithProductCount(): Promise<(Category & { productCount: number })[]> {
    try {
      // Get all categories first
      const allCategories = await db.select().from(categories);
      
      if (allCategories.length === 0) {
        if (process.env.NODE_ENV === 'development') {
          console.log("[STORAGE] getCategoriesWithProductCount - WARNING: No categories found in database");
        }
        return [];
      }
      
      // Get product counts for each category
      const productCountResults = await db
        .select({
          categoryId: products.categoryId,
          count: sql<number>`CAST(COUNT(*) AS INTEGER)`
        })
        .from(products)
        .where(isNotNull(products.categoryId))
        .groupBy(products.categoryId);
      
      if (process.env.NODE_ENV === 'development') {
        console.log(`[STORAGE] Found ${productCountResults.length} categories with products`);
      }
      
      // Create a map for quick lookup
      const countMap = new Map<string, number>();
      productCountResults.forEach(result => {
        if (result.categoryId) {
          countMap.set(result.categoryId, result.count);
        }
      });
      
      // Combine categories with their product counts
      const result = allCategories.map(category => ({
        ...category,
        productCount: countMap.get(category.id) || 0
      }));
      
      console.log(`[STORAGE] Returning ${result.length} categories with counts`);
      return result;
    } catch (error) {
      console.error("[STORAGE] Error in getCategoriesWithProductCount:", error);
      throw error;
    }
  }

  // Product operations
  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async getProductsByVendor(vendorId: string): Promise<any[]> {
    const rows = await db
      .select({ product: products, category: categories })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(products.vendorId, vendorId))
      .orderBy(desc(products.createdAt));
    // Flatten: attach category object onto each product for easy frontend use
    return rows.map(({ product, category }) => ({ ...product, category }));
  }

  async getProductsByCategory(categoryId: string): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.categoryId, categoryId));
  }

  async getFeaturedProducts(): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.isFeatured, true)).limit(8).orderBy(desc(products.createdAt));
  }

  async getAllProducts(): Promise<Product[]> {
    return await db.select().from(products).orderBy(desc(products.createdAt));
  }

  async updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product> {
    const [updatedProduct] = await db
      .update(products)
      .set({ ...product, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    return updatedProduct;
  }

  async deleteProduct(id: string): Promise<void> {
    // Remove cart items referencing this product (FK constraint)
    await db.delete(cartItems).where(eq(cartItems.productId, id));
    // Nullify productId in order items to preserve order history
    await db.update(orderItems).set({ productId: null }).where(eq(orderItems.productId, id));
    await db.delete(products).where(eq(products.id, id));
  }

  async getVendorStatistics(vendorId: string): Promise<{ totalOrders: number; revenue: number; totalProducts: number; rating: number }> {
    // Get total products for this vendor
    const vendorProducts = await db.select().from(products).where(eq(products.vendorId, vendorId));
    const totalProducts = vendorProducts.length;

    // For now, we'll return placeholder values for orders and revenue since order system isn't fully implemented
    // In a real implementation, you'd query orders table and calculate real statistics
    const totalOrders = 0;
    const revenue = 0;
    const vendor = await this.getVendor(vendorId);
    const rating = Number(vendor?.rating || 0);

    return {
      totalOrders,
      revenue,
      totalProducts,
      rating
    };
  }

  // Review operations
  async createReview(review: InsertReview): Promise<Review> {
    return await db.transaction(async (tx) => {
      const [newReview] = await tx.insert(reviews).values(review).returning();
      const [summary] = await tx
        .select({
          average: sql<string>`coalesce(avg(${reviews.rating}), 0)`,
          count: sql<string>`count(*)`,
        })
        .from(reviews)
        .where(eq(reviews.vendorId, review.vendorId));

      await tx
        .update(vendors)
        .set({
          rating: Number(summary.average).toFixed(2),
          reviewCount: Number(summary.count),
          updatedAt: new Date(),
        })
        .where(eq(vendors.id, review.vendorId));

      return newReview;
    });
  }

  async getReviewByOrderAndUser(orderId: string, userId: string): Promise<Review | undefined> {
    const [review] = await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.orderId, orderId), eq(reviews.userId, userId)));
    return review;
  }

  async getReviewsByVendor(vendorId: string): Promise<Review[]> {
    return await db
      .select()
      .from(reviews)
      .where(eq(reviews.vendorId, vendorId))
      .orderBy(desc(reviews.createdAt));
  }

  async searchProducts(params: { query?: string; location?: string; lat?: number; lng?: number; radius?: number; categoryId?: string }): Promise<any[]> {
    const { query, location, radius = 25, categoryId } = params;
    let searchLat = params.lat;
    let searchLng = params.lng;

    if (process.env.NODE_ENV === 'development') {
      console.log('SearchProducts called with params:', params);
    }

    // If location string provided but no lat/lng, geocode it via Nominatim
    if (location && searchLat === undefined && searchLng === undefined) {
      try {
        const geo = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(location)}&format=json&limit=1`,
          { headers: { 'User-Agent': 'FruitVend/1.0 (fruitvend123@gmail.com)', 'Accept': 'application/json' } }
        );
        if (geo.ok) {
          const geoData = await geo.json();
          if (geoData.length > 0) {
            searchLat = parseFloat(geoData[0].lat);
            searchLng = parseFloat(geoData[0].lon);
            console.log(`Geocoded "${location}" → lat:${searchLat} lng:${searchLng}`);
          }
        }
      } catch (e) {
        console.warn('Geocoding failed, falling back to text search:', e);
      }
    }
    
    let baseQuery = db
      .select({
        products: products,
        categories: categories,
        vendors: vendors
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .leftJoin(vendors, eq(products.vendorId, vendors.id));
    
    let conditions: any[] = [];
    
    // Add text search condition
    if (query) {
      conditions.push(sql`(LOWER(${products.name}) LIKE LOWER(${`%${query}%`}) 
                          OR LOWER(${products.description}) LIKE LOWER(${`%${query}%`})
                          OR LOWER(${categories.name}) LIKE LOWER(${`%${query}%`}))`);
    }
    
    // Add category filter condition
    if (categoryId) {
      if (process.env.NODE_ENV === 'development') {
        console.log('Adding category filter for categoryId:', categoryId);
      }
      conditions.push(sql`${products.categoryId} = ${categoryId}`);
    }
    
    // Add location-based filtering
    if (location) {
      if (searchLat !== undefined && searchLng !== undefined) {
        // Use Haversine distance formula (in miles) to filter vendors within radius
        // Vendors without lat/lng fall back to text matching via OR clause
        const radiusMiles = radius;
        conditions.push(sql`(
          (${vendors.latitude} IS NOT NULL AND ${vendors.longitude} IS NOT NULL AND
           3958.8 * acos(
             LEAST(1.0, cos(radians(${searchLat})) * cos(radians(CAST(${vendors.latitude} AS float)))
             * cos(radians(CAST(${vendors.longitude} AS float)) - radians(${searchLng}))
             + sin(radians(${searchLat})) * sin(radians(CAST(${vendors.latitude} AS float))))
           ) <= ${radiusMiles})
          OR
          (${vendors.latitude} IS NULL OR ${vendors.longitude} IS NULL)
        )`);
        console.log(`Using distance filter: radius=${radiusMiles}mi from (${searchLat},${searchLng})`);
      } else {
        // Fall back to text LIKE matching when geocoding failed
        const locationParts = location
          .split(',')
          .map((p: string) => p.trim())
          .filter((p: string) => p.length > 2);

        if (locationParts.length > 0) {
          const locationConditions = locationParts.flatMap((part: string) => [
            sql`LOWER(${vendors.address}) LIKE LOWER(${`%${part}%`})`,
            sql`LOWER(${vendors.businessName}) LIKE LOWER(${`%${part}%`})`,
          ]);
          const locationOr = locationConditions.reduce((acc: any, cond: any) =>
            sql`${acc} OR ${cond}`
          );
          conditions.push(sql`(${locationOr})`);
        }
      }
    }
    
    // Apply conditions if any
    if (conditions.length > 0) {
      const whereCondition = conditions.reduce((acc: any, cond: any) =>
        sql`${acc} AND ${cond}`
      );
      const results = await baseQuery.where(whereCondition).limit(50);
      console.log('SearchProducts returning filtered results, count:', results.length);
      return results;
    }
    
    // If no specific filters, return all products with joined data
    const results = await baseQuery.limit(50);
    console.log('SearchProducts returning all results, count:', results.length);
    return results;
  }

  // Team operations
  async createTeam(team: InsertTeam): Promise<Team> {
    const [newTeam] = await db.insert(teams).values(team).returning();
    return newTeam;
  }

  async getTeam(id: string): Promise<Team | undefined> {
    const [team] = await db.select().from(teams).where(eq(teams.id, id));
    return team;
  }

  async getTeamsByUser(userId: string): Promise<Team[]> {
    // Get teams where user is owner OR member
    const ownedTeams = await db
      .select()
      .from(teams)
      .where(eq(teams.ownerId, userId));
    
    const memberTeams = await db
      .select({ 
        id: teams.id,
        name: teams.name,
        description: teams.description,
        ownerId: teams.ownerId,
        type: teams.type,
        isActive: teams.isActive,
        createdAt: teams.createdAt,
        updatedAt: teams.updatedAt
      })
      .from(teams)
      .innerJoin(teamMemberships, eq(teams.id, teamMemberships.teamId))
      .where(eq(teamMemberships.userId, userId));
    
    // Combine and deduplicate
    const allTeams = [...ownedTeams];
    for (const memberTeam of memberTeams) {
      if (!allTeams.some(t => t.id === memberTeam.id)) {
        allTeams.push(memberTeam);
      }
    }
    
    console.log(`[TEAMS] getTeamsByUser(${userId}) found ${allTeams.length} teams:`, allTeams.map(t => ({ id: t.id, name: t.name, ownerId: t.ownerId })));
    return allTeams;
  }

  async updateTeam(id: string, team: Partial<InsertTeam>): Promise<Team> {
    const [updatedTeam] = await db
      .update(teams)
      .set({ ...team, updatedAt: new Date() })
      .where(eq(teams.id, id))
      .returning();
    return updatedTeam;
  }

  // Team membership operations
  async addTeamMember(membership: InsertTeamMembership): Promise<TeamMembership> {
    const [newMembership] = await db.insert(teamMemberships).values(membership).returning();
    return newMembership;
  }

  async getTeamMembers(teamId: string): Promise<TeamMembership[]> {
    return await db.select().from(teamMemberships).where(eq(teamMemberships.teamId, teamId));
  }

  async removeTeamMember(teamId: string, userId: string): Promise<void> {
    await db
      .delete(teamMemberships)
      .where(and(eq(teamMemberships.teamId, teamId), eq(teamMemberships.userId, userId)));
  }

  // Order operations
  async createOrder(order: InsertOrder): Promise<Order> {
    const [newOrder] = await db.insert(orders).values(order).returning();
    return newOrder;
  }

  async getOrder(id: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }

  async getOrdersByUser(userId: string): Promise<Order[]> {
    return await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  }

  async getOrdersByVendor(vendorId: string): Promise<Order[]> {
    return await db.select().from(orders).where(eq(orders.vendorId, vendorId)).orderBy(desc(orders.createdAt));
  }

  async getOrdersByTeam(teamId: string): Promise<Order[]> {
    return await db.select().from(orders).where(eq(orders.teamId, teamId)).orderBy(desc(orders.createdAt));
  }

  async updateOrderStatus(id: string, status: string): Promise<Order> {
    const [updatedOrder] = await db
      .update(orders)
      .set({ status, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    return updatedOrder;
  }

  // Order item operations
  async addOrderItem(orderItem: InsertOrderItem): Promise<OrderItem> {
    const [newOrderItem] = await db.insert(orderItems).values(orderItem).returning();
    return newOrderItem;
  }

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    return await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  }

  // Cart operations
  async addToCart(cartItem: InsertCartItem): Promise<CartItem> {
    // Check if item already exists in cart
    const existing = await db
      .select()
      .from(cartItems)
      .where(
        and(
          eq(cartItems.userId, cartItem.userId!),
          eq(cartItems.productId, cartItem.productId!),
          cartItem.teamId ? eq(cartItems.teamId, cartItem.teamId) : sql`team_id IS NULL`
        )
      );

    if (existing.length > 0) {
      // Update quantity
      const [updatedItem] = await db
        .update(cartItems)
        .set({ 
          quantity: existing[0].quantity + cartItem.quantity,
          updatedAt: new Date()
        })
        .where(eq(cartItems.id, existing[0].id))
        .returning();
      return updatedItem;
    } else {
      // Add new item
      const [newCartItem] = await db.insert(cartItems).values(cartItem).returning();
      return newCartItem;
    }
  }

  async getCartItems(userId: string, teamId?: string): Promise<any[]> {
    const condition = teamId 
      ? and(eq(cartItems.userId, userId), eq(cartItems.teamId, teamId))
      : and(eq(cartItems.userId, userId), sql`team_id IS NULL`);
    
    return await db
      .select({
        id: cartItems.id,
        userId: cartItems.userId,
        productId: cartItems.productId,
        quantity: cartItems.quantity,
        teamId: cartItems.teamId,
        createdAt: cartItems.createdAt,
        updatedAt: cartItems.updatedAt,
        product: {
          productId: products.id,
          name: products.name,
          price: products.price,
          unit: products.unit,
          imageUrl: products.imageUrl,
          vendor: {
            vendorId: vendors.id,
            businessName: vendors.businessName
          }
        }
      })
      .from(cartItems)
      .innerJoin(products, eq(cartItems.productId, products.id))
      .innerJoin(vendors, eq(products.vendorId, vendors.id))
      .where(condition);
  }

  async updateCartItem(id: string, quantity: number): Promise<CartItem> {
    const [updatedItem] = await db
      .update(cartItems)
      .set({ quantity, updatedAt: new Date() })
      .where(eq(cartItems.id, id))
      .returning();
    return updatedItem;
  }

  async removeFromCart(id: string): Promise<void> {
    await db.delete(cartItems).where(eq(cartItems.id, id));
  }

  async clearCart(userId: string, teamId?: string): Promise<void> {
    const condition = teamId 
      ? and(eq(cartItems.userId, userId), eq(cartItems.teamId, teamId))
      : and(eq(cartItems.userId, userId), sql`team_id IS NULL`);
    
    await db.delete(cartItems).where(condition);
  }

  // Subscription plan operations
  async createSubscriptionPlan(plan: InsertSubscriptionPlan): Promise<SubscriptionPlan> {
    const [newPlan] = await db.insert(subscriptionPlans).values(plan).returning();
    return newPlan;
  }

  async getAllSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    try {
      console.log('=== DatabaseStorage.getAllSubscriptionPlans ===');
      const plans = await db.select().from(subscriptionPlans)
        .where(eq(subscriptionPlans.isActive, true))
        .orderBy(subscriptionPlans.price);
      
      console.log(`Found ${plans.length} active subscription plans`);
      plans.forEach(plan => {
        console.log(`- ${plan.name}: $${plan.price}/${plan.interval} (ID: ${plan.id})`);
      });
      
      return plans;
    } catch (error) {
      console.error('Error in getAllSubscriptionPlans:', error);
      throw new Error(`Failed to fetch subscription plans: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async getSubscriptionPlan(id: string): Promise<SubscriptionPlan | undefined> {
    const [plan] = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.id, id));
    return plan;
  }

  async updateSubscriptionPlan(id: string, plan: Partial<InsertSubscriptionPlan>): Promise<SubscriptionPlan> {
    const [updatedPlan] = await db
      .update(subscriptionPlans)
      .set({ ...plan, updatedAt: new Date() })
      .where(eq(subscriptionPlans.id, id))
      .returning();
    return updatedPlan;
  }

  // Vendor subscription operations
  async createVendorSubscription(subscription: InsertVendorSubscription): Promise<VendorSubscription> {
    const [newSubscription] = await db.insert(vendorSubscriptions).values(subscription).returning();
    return newSubscription;
  }

  async getVendorSubscription(vendorId: string): Promise<VendorSubscription | undefined> {
    const [subscription] = await db
      .select()
      .from(vendorSubscriptions)
      .where(eq(vendorSubscriptions.vendorId, vendorId));
    return subscription;
  }

  async updateVendorSubscription(id: string, subscription: Partial<InsertVendorSubscription>): Promise<VendorSubscription> {
    const [updatedSubscription] = await db
      .update(vendorSubscriptions)
      .set({ ...subscription, updatedAt: new Date() })
      .where(eq(vendorSubscriptions.id, id))
      .returning();
    return updatedSubscription;
  }

  async cancelVendorSubscription(vendorId: string): Promise<VendorSubscription> {
    const [canceledSubscription] = await db
      .update(vendorSubscriptions)
      .set({ 
        status: 'canceled',
        canceledAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(vendorSubscriptions.vendorId, vendorId))
      .returning();
    return canceledSubscription;
  }

  // Fee structure operations
  async createFeeStructure(fee: InsertFeeStructure): Promise<FeeStructure> {
    const [newFee] = await db.insert(feeStructure).values(fee).returning();
    return newFee;
  }

  async getFeeStructure(): Promise<FeeStructure[]> {
    return await db.select().from(feeStructure).where(eq(feeStructure.isActive, true));
  }

  async updateFeeStructure(id: string, fee: Partial<InsertFeeStructure>): Promise<FeeStructure> {
    const [updatedFee] = await db
      .update(feeStructure)
      .set({ ...fee, updatedAt: new Date() })
      .where(eq(feeStructure.id, id))
      .returning();
    return updatedFee;
  }

  async deleteFeeStructure(id: string): Promise<void> {
    await db.update(feeStructure)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(feeStructure.id, id));
  }

  async calculateOrderFees(orderAmount: number, vendorId: string, subscriptionTier?: string, payoutMethod: string = 'standard'): Promise<any> {
    // Get vendor subscription if not provided
    let tier = subscriptionTier;
    if (!tier) {
      const subscription = await this.getVendorSubscription(vendorId);
      if (subscription && subscription.planId) {
        const plan = await this.getSubscriptionPlan(subscription.planId);
        tier = plan?.name.toLowerCase();
      } else {
        tier = 'basic'; // Default to basic if no subscription
      }
    }

    // Get applicable fees
    const fees = await db.select().from(feeStructure)
      .where(and(
        eq(feeStructure.isActive, true),
        eq(feeStructure.subscriptionTier, tier!)
      ));

    let totalFees = 0;
    const feeBreakdown: any[] = [];

    for (const fee of fees) {
      let feeAmount = 0;
      
      // Skip payout fees that don't match the selected method
      if (fee.feeType === 'payout') {
        const isStandardPayout = fee.feeName.toLowerCase().includes('standard');
        const isInstantPayout = fee.feeName.toLowerCase().includes('instant');
        
        if (payoutMethod === 'standard' && isInstantPayout) {
          continue; // Skip instant payout fees when standard is selected
        }
        if (payoutMethod === 'instant' && isStandardPayout) {
          continue; // Skip standard payout fees when instant is selected
        }
      }
      
      if (fee.feeType === 'transaction') {
        // Calculate percentage + fixed fee
        const percentageFee = orderAmount * parseFloat(fee.feeRate || '0');
        feeAmount = percentageFee + parseFloat(fee.fixedFee || '0');
        
        // Apply min/max limits
        if (fee.minFee && feeAmount < parseFloat(fee.minFee)) {
          feeAmount = parseFloat(fee.minFee);
        }
        if (fee.maxFee && feeAmount > parseFloat(fee.maxFee)) {
          feeAmount = parseFloat(fee.maxFee);
        }
      } else if (fee.fixedFee) {
        feeAmount = parseFloat(fee.fixedFee);
      }

      if (feeAmount > 0) {
        totalFees += feeAmount;
        feeBreakdown.push({
          name: fee.feeName,
          type: fee.feeType,
          amount: feeAmount,
          description: fee.description
        });
      }
    }

    return {
      totalFees: Math.round(totalFees * 100) / 100, // Round to 2 decimal places
      feeBreakdown,
      subscriptionTier: tier
    };
  }

  async deleteVendorSubscription(id: string): Promise<void> {
    await db.delete(vendorSubscriptions).where(eq(vendorSubscriptions.id, id));
  }

  // Email verification operations
  async createEmailVerificationToken(data: InsertEmailVerificationToken): Promise<EmailVerificationToken> {
    const [token] = await db.insert(emailVerificationTokens).values(data).returning();
    return token;
  }

  async getEmailVerificationToken(token: string): Promise<EmailVerificationToken | undefined> {
    const [verificationToken] = await db
      .select()
      .from(emailVerificationTokens)
      .where(and(
        eq(emailVerificationTokens.token, token),
        sql`${emailVerificationTokens.expiresAt} > NOW()`,
        sql`${emailVerificationTokens.usedAt} IS NULL`
      ));
    return verificationToken;
  }

  async markEmailAsVerified(userId: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        emailVerified: true, 
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async deleteEmailVerificationToken(tokenId: string): Promise<void> {
    await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.id, tokenId));
  }

  // Password reset token methods
  async createPasswordResetToken(data: InsertPasswordResetToken): Promise<PasswordResetToken> {
    const [token] = await db.insert(passwordResetTokens).values(data).returning();
    return token;
  }

  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
    const [resetToken] = await db
      .select()
      .from(passwordResetTokens)
      .where(and(
        eq(passwordResetTokens.token, token),
        sql`${passwordResetTokens.expiresAt} > NOW()`,
        sql`${passwordResetTokens.usedAt} IS NULL`
      ));
    return resetToken;
  }

  async markPasswordResetTokenUsed(tokenId: string): Promise<void> {
    await db
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, tokenId));
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        passwordHash,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async deletePasswordResetToken(tokenId: string): Promise<void> {
    await db.delete(passwordResetTokens).where(eq(passwordResetTokens.id, tokenId));
  }
}

export const storage = new DatabaseStorage();
