# FruitVend - Local Fruit Marketplace

## Overview
FruitVend is a modern web application connecting consumers with local fruit growers and vendors. Its core purpose is to enable users to discover fresh produce, manage team purchases, and maintain vendor profiles. The platform emphasizes location-based services and community-driven commerce, built with a full-stack TypeScript architecture. The vision is to create a thriving local marketplace that empowers growers and provides consumers with easy access to fresh, local produce, fostering community and healthy eating habits.

## User Preferences
Preferred communication style: Simple, everyday language.

## Recent Changes
**August 30, 2025 - Complete Custom Authentication System:**
- **Feature**: Multi-provider authentication interface replacing Replit OAuth redirects
- **Implementation**: Custom auth page (`/auth`) with 5 authentication options:
  - Continue with Replit (working OAuth integration)
  - Continue with Email (full signup/signin form with validation)
  - Continue with GitHub (placeholder for future setup)
  - Continue with Apple (placeholder for future setup) 
  - Continue with X/Twitter (placeholder for future setup)
- **Email Authentication**: Complete implementation with React Hook Form, Zod validation, bcrypt password hashing
- **Database Integration**: Added `getUserByEmail()` and `createUser()` methods to storage layer
- **Files Updated**: `client/src/pages/custom-auth.tsx`, `client/src/pages/landing.tsx`, `server/routes.ts`, `server/storage.ts`
- **User Experience**: Users stay within FruitVend interface instead of external OAuth consent pages
- **Security**: Password hashing with bcrypt, email verification integration, proper form validation
- **Status**: Production-ready custom authentication system with professional multi-provider interface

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