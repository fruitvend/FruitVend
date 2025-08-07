# FruitVend - Local Fruit Marketplace

## Overview

FruitVend is a modern web application that connects consumers with local fruit growers and vendors. The platform enables users to discover fresh produce in their area, manage team purchases, and maintain vendor profiles. Built with a full-stack TypeScript architecture, the application emphasizes location-based services and community-driven commerce.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

### August 6, 2025
- ✅ **Location Search Functionality Fixed**: Enhanced searchProducts function to properly handle location-based filtering with vendor address matching
- ✅ **Frontend Data Structure Update**: Updated marketplace page to handle nested API response structure (products, categories, vendors)  
- ✅ **Search Result Accuracy**: Location searches now correctly filter by vendor address and business name (e.g., "Minnesota", "Saint Paul")
- ✅ **Empty Search Handling**: Searches for non-existent locations now return empty results instead of all products
- ✅ **Product Display Enhancement**: Fixed marketplace and categories pages to show proper messages for different loading and empty states
- ✅ **UI Text Color Fix**: Updated "All Categories" page header text to display in black for better readability
- ✅ **Fresh Picks Landing Page Enhancement**: Moved "Fresh Picks This Week" section above "Get Started Today" button, made all feature cards clickable to redirect to login, and added "View All Products" button to fresh picks section
- ✅ **Vendor Page Logic Fixes**: Fixed navigation to only show vendor options when user has vendor profile, improved text visibility in dashboard, added functional edit buttons for inventory items, and included featured product info dialog
- 🔄 **Cross-Domain Authentication Issue**: Addressing authentication failures on replit.run production domain by implementing universal callback strategy and enhanced domain fallback logic

### February 5, 2025
- ✅ **Vendor Dashboard UX Enhancement**: Removed "Join as Vendor" button for users who are already registered vendors
- ✅ **Featured Product Fee Information**: Added informative popup dialog explaining $2.99/week fee and benefits for featured products
- ✅ **Conditional Navigation**: Enhanced vendor dashboard to show personalized welcome message for existing vendors
- ✅ **Product Display Optimization**: Fixed marketplace page by removing duplicate product sections and improving category messaging
- ✅ **CRITICAL Authentication Fix**: Resolved persistent login callback failures by fixing localhost callback URL configuration
- ✅ **Custom Domain Authentication**: Fixed incorrect redirects to fruitvend.replit.com and configured proper callback URLs for deployment
- ✅ **Enhanced Error Handling**: Added comprehensive error messages and fallback strategies for authentication issues
- ✅ **Session Management**: Improved session configuration with proper cookie settings and rolling sessions
- 🚀 **Deployment Ready**: Application fully prepared for custom domain deployment to fruitvend.com with working authentication

### February 4, 2025
- ✅ **User Role Separation System**: Implemented comprehensive role-based access control with three distinct user types
- ✅ **Admin Access Control**: Secured admin-only functions (fee management, subscription plans, category creation) to fruitvend123@gmail.com
- ✅ **Vendor Access Control**: Created vendor-specific access to product management and vendor dashboard features
- ✅ **Customer Access Control**: Set default customer role for all new registrations with appropriate marketplace access
- ✅ **Database Schema Update**: Added role field to users table with automatic role assignment based on email and vendor registration
- ✅ **Authentication Middleware**: Created requireAdmin, requireVendor, and requireCustomer middleware for API endpoint protection
- ✅ **Navigation Enhancement**: Updated navigation to show role-appropriate menu items and access controls
- ✅ **Seller Resources Fix**: Fixed non-functional "Access Resource" buttons with proper click handlers for different content types

### February 2, 2025
- ✅ **Vendor Account Creation Flow**: Fixed critical vendor registration issue by adding proper account creation flow for non-authenticated users
- ✅ **Authentication Clarity**: Added clear explanation that vendors must create accounts before business registration
- ✅ **User Experience Improvement**: Enhanced vendor registration page with step-by-step account creation process and benefits section
- ✅ **Landing Page Color Refinements**: Updated color scheme with elegant gray text and white glow effects for better visual appeal and readability

### February 1, 2025
- ✅ **Email System Complete**: Implemented SendGrid email integration with automated vendor welcome and order confirmation emails
- ✅ **Professional Email Templates**: Created beautiful HTML email templates with FruitVend branding and responsive design
- ✅ **Vendor Onboarding**: Added automatic welcome email when vendors complete registration with dashboard links and support info
- ✅ **Order Notifications**: Integrated order confirmation emails with tracking details and professional styling
- ✅ **Landing Page Enhanced**: Restored simplified green-themed landing page with improved text readability using drop shadows and better contrast
- ✅ **Main Page Color Scheme**: Transformed home page with vibrant gradient backgrounds flowing from green to orange tones
- ✅ **Navigation Enhancement**: Added backdrop blur effects and improved visual hierarchy across all pages
- ✅ **Design Consistency**: Maintained cohesive fruit marketplace theme while ensuring excellent text visibility

### January 31, 2025
- ✅ **Live Chat System Complete**: Implemented fully functional real-time chat using WebSocket technology for instant customer-support communication
- ✅ **WebSocket Integration**: Added WebSocket server for real-time messaging with typing indicators, connection status, and message delivery
- ✅ **Chat UI Components**: Built complete chat interface with floating chat widget, message history, and professional styling
- ✅ **Multi-Page Chat Support**: Integrated live chat widget on home, marketplace, and vendor support pages for comprehensive coverage
- ✅ **Subscription System Complete**: Added comprehensive subscription plans (Basic $19.99, Professional $49.99, Premium $99.99) with Stripe integration
- ✅ **Database Schema Extended**: Added subscription_plans and vendor_subscriptions tables with full relations
- ✅ **Subscription Frontend**: Built complete subscription page with payment processing using Stripe Elements
- ✅ **Vendor Dashboard Enhanced**: Added subscription status display with upgrade options
- ✅ **Text Visibility Fixed**: Updated color scheme across vendors, team workspace, and orders pages to ensure proper text visibility using `text-gray-600 dark:text-gray-400` instead of problematic `text-black font-medium`
- ✅ **Fee Management System**: Built comprehensive fee structure management with configurable transaction, listing, and processing fees
- ✅ **Vendor Registration**: Created complete vendor onboarding system with multi-step registration process
- ✅ **Vendor Support Center**: Added comprehensive support system with FAQ, contact forms, and multiple support channels
- ✅ **Seller Resources Hub**: Built extensive resource library with guides, tutorials, webinars, and success stories for vendor growth
- ✅ **Add Product System**: Built comprehensive product management with detailed forms for vendors to add new inventory
- ✅ **Vendor Registration Fixed**: Resolved "Complete Registration" button functionality by fixing field mapping issues
- ✅ **Address Autocomplete**: Added free OpenStreetMap-based address suggestions to vendor registration using Nominatim API

### System Features
- **Subscription Tiers**: Three plans with different feature sets (basic listings, priority placement, analytics, bulk upload)
- **Stripe Integration**: Full payment processing with customer management and subscription lifecycle
- **Database**: PostgreSQL with proper subscription tracking and vendor association
- **UI/UX**: Professional subscription cards with feature comparisons and clear upgrade paths

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: Zustand for local state (cart management) and TanStack React Query for server state
- **UI Framework**: Radix UI components with shadcn/ui design system
- **Styling**: Tailwind CSS with custom fruit-themed color palette
- **Build Tool**: Vite for development and production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Authentication**: Replit Auth (OIDC-based) with session management
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **API Design**: RESTful endpoints with centralized error handling

### Database & ORM
- **Database**: PostgreSQL (configured for Neon serverless)
- **ORM**: Drizzle ORM with schema-first approach
- **Migrations**: Drizzle Kit for database schema management
- **Connection**: Connection pooling with @neondatabase/serverless

## Key Components

### Authentication System
- **Provider**: Replit Auth integration with OpenID Connect
- **Session Management**: Server-side sessions stored in PostgreSQL
- **Authorization**: Route-level protection with authentication middleware
- **User Management**: Automatic user creation and profile management

### Core Business Entities
- **Users**: Profile management with location data
- **Vendors**: Business profiles with geolocation capabilities
- **Products**: Inventory management with categorization
- **Categories**: Product classification system
- **Orders**: Purchase tracking and order history
- **Cart**: Session-based shopping cart functionality
- **Teams**: Collaborative purchasing for organizations

### Location Services
- **Geolocation**: Browser-based location detection
- **Vendor Discovery**: Radius-based vendor search
- **Address Management**: Geocoding integration capability

### UI Component System
- **Design System**: shadcn/ui with Radix UI primitives
- **Theming**: CSS custom properties with light/dark mode support
- **Icons**: Lucide React icon library
- **Forms**: React Hook Form with Zod validation
- **Responsive Design**: Mobile-first approach with Tailwind breakpoints

## Data Flow

### Authentication Flow
1. User accesses protected route
2. Middleware checks session validity
3. Redirect to Replit Auth if unauthenticated
4. OIDC callback creates/updates user session
5. User profile stored in PostgreSQL

### Product Discovery Flow
1. User provides location (manual or geolocation)
2. Frontend queries vendors within specified radius
3. Backend performs geospatial queries using PostGIS functions
4. Results filtered and paginated for display
5. Product catalog loaded for discovered vendors

### Shopping Cart Flow
1. Cart state managed locally with Zustand
2. Cart items synchronized with backend API
3. Authentication required for cart persistence
4. Order creation combines cart items with user/vendor data

### Team Management Flow
1. Users can create or join teams
2. Team members can collaborate on purchases
3. Shared cart functionality for team orders
4. Role-based permissions for team management

## External Dependencies

### Core Runtime Dependencies
- **@neondatabase/serverless**: PostgreSQL connection management
- **@tanstack/react-query**: Server state management and caching
- **drizzle-orm**: Type-safe database operations
- **express**: Web server framework
- **passport**: Authentication middleware

### UI/UX Dependencies
- **@radix-ui/***: Accessible UI primitives
- **tailwindcss**: Utility-first CSS framework
- **lucide-react**: Icon library
- **wouter**: Lightweight React router
- **zustand**: State management

### Development Dependencies
- **vite**: Build tool and development server
- **typescript**: Type checking and compilation
- **drizzle-kit**: Database migration tool

### Authentication Dependencies
- **openid-client**: OIDC authentication
- **connect-pg-simple**: PostgreSQL session store
- **express-session**: Session middleware

## Deployment Strategy

### Build Process
- **Frontend**: Vite builds React application to `dist/public`
- **Backend**: esbuild bundles Express server to `dist/index.js`
- **Database**: Drizzle migrations applied via `drizzle-kit`

### Environment Configuration
- **DATABASE_URL**: PostgreSQL connection string (required)
- **SESSION_SECRET**: Session encryption key
- **REPL_ID**: Replit environment identifier
- **ISSUER_URL**: OIDC provider endpoint

### Production Setup
- **Server**: Single Express server serves both API and static files
- **Database**: PostgreSQL with connection pooling
- **Sessions**: Persistent session storage in database
- **Static Assets**: Served directly by Express in production

### Development Workflow
- **Hot Reload**: Vite HMR for frontend development
- **API Proxy**: Vite dev server proxies API requests to Express
- **Database**: Local PostgreSQL or remote Neon instance
- **Type Safety**: Shared TypeScript types between frontend/backend