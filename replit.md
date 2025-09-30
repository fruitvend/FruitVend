# FruitVend - Local Fruit Marketplace

## Overview
FruitVend is a modern web application connecting consumers with local fruit growers and vendors. Its core purpose is to enable users to discover fresh produce, manage team purchases, and maintain vendor profiles. The platform emphasizes location-based services and community-driven commerce, built with a full-stack TypeScript architecture. The vision is to create a thriving local marketplace that empowers growers and provides consumers with easy access to fresh, local produce, fostering community and healthy eating habits.

## User Preferences
Preferred communication style: Simple, everyday language.

## Recent Changes
**September 30, 2025 - Vendor Order Management & Email Notifications:**
- **Feature**: Complete vendor order management system with email notifications
- **Implementation**:
  - Created `/vendor-orders` page for vendors to view and manage their orders
  - Added PATCH `/api/orders/:orderId/status` endpoint with vendor-only authorization and status validation
  - Enhanced email service with comprehensive order confirmation templates for customers
  - Added vendor notification emails with order details, customer info, and shipping address
  - Integrated email notifications into payment completion flow
  - Added route to App.tsx and link from vendor dashboard
- **Files Added**: `client/src/pages/vendor-orders.tsx`
- **Files Updated**: `server/routes.ts`, `server/emailService.ts`, `client/src/App.tsx`, `client/src/pages/vendor-dashboard.tsx`
- **Security Features**: 
  - Only vendors can update order status (customers are blocked)
  - Vendors can only update orders containing their products
  - Status validation against allowed values
- **Known Limitations**: 
  - Multi-vendor orders: Current implementation allows any vendor with products in an order to update the entire order status. Future enhancement should implement per-vendor status tracking and aggregation.
- **Status**: ✅ Production-ready with comprehensive order management and email notifications

**September 30, 2025 - Complete Payment Flow with Cart Clearing:**
- **Feature**: Production-ready checkout flow with automatic cart clearing and order creation
- **Implementation**: 
  - Added `paymentIntentId` (unique) and shipping fields to `orders` table for payment tracking and idempotency
  - Created POST `/api/payment/complete` endpoint that verifies Stripe payment, creates order, and clears cart
  - Updated checkout page to call completion endpoint after successful payment
  - Added redirect fallback to order confirmation page to handle 3DS authentication flows
  - Implemented sessionStorage persistence for shipping data across redirects
- **Files Updated**: `server/routes.ts`, `client/src/pages/checkout.tsx`, `client/src/pages/order-confirmation.tsx`, `shared/schema.ts`
- **Database Schema Updates**:
  - `orders` table: Added `payment_intent_id` (unique), `shipping_first_name`, `shipping_last_name`, `shipping_email`, `shipping_phone`, `shipping_address`, `shipping_city`, `shipping_state`, `shipping_zip_code`, `shipping_country`
- **Security Features**: Server-side payment verification with Stripe, idempotency checks to prevent duplicate orders, team membership authorization before checkout
- **User Experience**: Expanded country dropdown to 190+ countries (including Palestine, excluding Israel), state field conditional based on US selection
- **Status**: ✅ Production-ready with complete order creation and cart clearing functionality

**August 31, 2025 - Password Reset System Complete:**
- **Feature**: Complete password reset functionality with email verification
- **Implementation**: SendGrid integration with 2-hour expiring tokens and one-time use security
- **Files Added**: `client/src/pages/forgot-password.tsx`, `client/src/pages/reset-password.tsx`
- **Files Updated**: `server/routes.ts`, `server/emailService.ts`, `server/storage.ts`, `shared/schema.ts`
- **Database Schema Updates**: Development database enhanced with:
  - `username` column added to `users` table with unique constraint
  - `password_reset_tokens` table created with token management
- **Security Features**: Token expiration (2 hours), one-time use, doesn't reveal email existence
- **Status**: ✅ Development working perfectly, ⚠️ Production needs database schema sync

**CRITICAL: Production Database Schema Sync Required**
- **Issue**: Production database missing schema updates (username column + password_reset_tokens table)
- **Error**: 500 Internal Server Error on fruitvend.com password reset attempts
- **Solution Needed**: Apply same database schema changes to production:
  ```sql
  ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR UNIQUE;
  CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR NOT NULL UNIQUE,
    email VARCHAR NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    used_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
  );
  ```

**August 30, 2025 - Email Verification System & Enhanced User Schema:**
- **Feature**: Complete email verification system for new user accounts
- **Implementation**: SendGrid integration with 24-hour expiring verification tokens
- **Files Added**: `server/emailService.ts`, `client/src/pages/verify-email.tsx`
- **Files Updated**: `server/replitAuth.ts`, `server/routes.ts`, `server/storage.ts`, `shared/schema.ts`
- **Database Schema Updates**: Enhanced users table with comprehensive authentication columns:
  - `email_verified` (boolean) - Email verification status
  - `email_verification_token` (varchar) - Verification token storage
  - `email_verification_expiry` (timestamp) - Token expiration management
  - `password_hash` (varchar) - For future local authentication support
  - `oauth_id` (varchar) - OAuth provider identification
- **Integration**: Seamless integration with existing Replit Auth (OIDC) flow
- **Data**: 2 existing users migrated successfully with all new columns
- **Status**: Production-ready with enhanced authentication capabilities

**August 19, 2025 - Production Error Fix:**
- **Issue**: `Cannot read properties of undefined (reading 'name')` error in production subscription flow
- **Root Cause**: Subscription plan data not loading properly, causing null reference errors
- **Solution**: Added comprehensive null safety checks across subscription components
- **Files Updated**: `client/src/pages/subscription.tsx`, `client/src/components/plan-comparison-slider.tsx`
- **Enhanced Debugging**: Added production environment diagnostics and detailed logging
- **Status**: Code fixes ready for deployment to production

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: Zustand for local state (e.g., cart) and TanStack React Query for server state
- **UI Framework**: Radix UI components with shadcn/ui design system
- **Styling**: Tailwind CSS with a custom fruit-themed color palette
- **Build Tool**: Vite

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **Authentication**: Replit Auth (OIDC-based) with session management
- **Session Storage**: PostgreSQL-backed sessions using `connect-pg-simple`
- **API Design**: RESTful endpoints with centralized error handling

### Database & ORM
- **Database**: PostgreSQL (configured for Neon serverless)
- **ORM**: Drizzle ORM with a schema-first approach
- **Migrations**: Drizzle Kit for database schema management

### Key Components
- **Authentication System**: Replit Auth integration with OpenID Connect, server-side sessions in PostgreSQL, route-level protection, and automatic user creation/profile management.
- **Core Business Entities**: Users, Vendors, Products, Categories, Orders, Cart, and Teams.
- **Location Services**: Enhanced Google Maps Places API integration with real-time location autocomplete, improved search interface, and persistent user location management.
- **UI Component System**: shadcn/ui with Radix UI primitives, CSS custom properties for theming (light/dark mode), Lucide React icons, React Hook Form with Zod validation, and a mobile-first responsive design.
- **Live Chat System**: Real-time chat using WebSockets with a floating widget, message history, and multi-page support.
- **Subscription System**: Multiple subscription tiers (Basic, Professional, Premium) with comprehensive Stripe integration featuring payment intent and setup intent fallback mechanisms for reliable payment processing, managed in the database with Interactive Plan Comparison Slider.
- **Vendor Management**: Comprehensive onboarding, product management, support center, and seller resources hub.
- **Fee Management System**: Optimized vendor-friendly fee structure with three subscription tiers (Basic: FREE with 4.99% + $0.30, Professional: $15/month with 3.5% + $0.25, Premium: $30/month with 1.99% + $0.20 with waived fees for orders >$50), comprehensive payment processing options (credit cards, digital wallets, bank transfers), flexible payout systems with tier-based benefits, and fully functional Interactive Plan Comparison Slider with smooth animations.
- **Advanced Analytics & API System**: Premium tier includes comprehensive business intelligence dashboard with sales analytics, customer demographics, inventory tracking, performance metrics, trend analysis, and RESTful API access for third-party integrations, automated reporting, and custom business intelligence tools.

## External Dependencies

- **@neondatabase/serverless**: PostgreSQL connection management
- **@tanstack/react-query**: Server state management and caching
- **drizzle-orm**: Type-safe database operations
- **express**: Web server framework
- **passport**: Authentication middleware
- **@radix-ui/***: Accessible UI primitives
- **tailwindcss**: Utility-first CSS framework
- **lucide-react**: Icon library
- **wouter**: Lightweight React router
- **zustand**: State management
- **vite**: Build tool and development server
- **typescript**: Type checking and compilation
- **drizzle-kit**: Database migration tool
- **openid-client**: OIDC authentication
- **connect-pg-simple**: PostgreSQL session store
- **express-session**: Session middleware
- **SendGrid**: Email integration (for vendor welcome and order confirmations)
- **Stripe**: Payment processing for subscriptions
- **OpenStreetMap Nominatim API**: Address autocomplete for vendor registration