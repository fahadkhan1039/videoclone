# TikTok Coin Purchase Platform

## Overview

This is a full-stack web application for purchasing TikTok coins, built with a modern React frontend and Node.js/Express backend. The application allows users to buy TikTok coins with Nigerian Naira (NGN) through the Squad payment gateway at a rate of ₦1.50 per coin.

## User Preferences

Preferred communication style: Simple, everyday language.
Design preferences: Extremely simple, fast, and easy design with minimal elements on screen. No complex animations or heavy content - just essential features.
Coin limits: Minimum 100 coins, maximum 50,000 coins.
Color scheme: Dark background with Cash App green and orange accents, white cards.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Framework**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom TikTok-themed colors
- **State Management**: TanStack Query (React Query) for server state
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js for REST API
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Validation**: Zod schemas shared between frontend and backend
- **Session Management**: PostgreSQL session storage with connect-pg-simple

### Development Setup
- **Package Manager**: npm with lockfile version 3
- **TypeScript**: Strict mode enabled with modern ES modules
- **Build Process**: esbuild for server bundling, Vite for client bundling
- **Development Server**: tsx for TypeScript execution with hot reload

## Key Components

### Database Schema
- **Users Table**: Basic user management with username/password
- **Coin Orders Table**: Tracks TikTok coin purchases with transaction references
  - TikTok username validation (must start with @)
  - Coin amount limits (1-10,000 coins)
  - Price storage in kobo (Nigerian cents)
  - Transaction reference for payment tracking
  - Order status (pending, completed, failed)

### API Endpoints
- `POST /api/orders` - Create new coin order with validation
- `GET /api/orders/:id` - Retrieve order details
- `GET /api/verify-tiktok/:username` - Verify TikTok profile and retrieve user data
- Built-in duplicate transaction prevention
- Comprehensive error handling with Zod validation

### Payment Integration
- **VPI Integration Ready** - All previous payment gateways cleared
- Clean slate for VPI payment gateway implementation 
- Frontend placeholder at `client/src/pages/home.tsx` lines 243-265
- Backend VPI endpoints ready at `server/routes.ts` lines 436-451
- All non-payment systems fully functional and tested

### UI Components
- Responsive design optimized for mobile and desktop
- Dark theme with TikTok branding colors
- Form validation with real-time feedback
- Toast notifications for user feedback
- Loading states and error handling
- **Enhanced TikTok Profile Verification**: Multi-source real-time username verification extracting authentic display names with emojis, real TikTok CDN profile pictures, and verification status using Claptools, Picuki, and direct TikTok integration

## Data Flow

1. **Order Creation Flow**:
   - User enters TikTok username and coin amount
   - **Enhanced multi-source TikTok verification** extracts authentic profile data with real display names, emojis, and TikTok CDN profile pictures
   - Frontend validates input using shared Zod schemas
   - Price calculation at ₦17 per coin
   - **TransactPay Standard Kit** modal opens with secure encryption
   - Unique transaction reference prevents duplicate orders
   - On successful payment, order is created in database
   - Order marked as "completed" immediately after payment

2. **Validation Chain**:
   - Client-side validation for immediate feedback
   - Server-side validation using same schemas
   - Database constraints for data integrity
   - Duplicate transaction prevention

3. **Error Handling**:
   - Zod validation errors formatted for user display
   - HTTP status codes for different error types
   - Toast notifications for user feedback
   - Graceful fallbacks for network issues

## External Dependencies

### Payment Processing
- **TransactPay Nigeria**: Leading Nigerian payment processor (transactworld.com.ng)
- RSA-encrypted secure transactions with automatic encryption via SDK
- TransactPay Standard Kit JavaScript SDK integration
- Real-time payment callbacks and webhook support

### TikTok Profile Verification
- **Claptools TikTok Analytics**: Primary source for authentic TikTok profile data
- **Picuki**: Secondary source for profile verification and data extraction
- **Direct TikTok Integration**: Fallback method for real-time profile scraping
- Multi-source approach ensures maximum accuracy and reliability

### Database & Hosting
- **Neon Database**: Serverless PostgreSQL provider
- Connection pooling and automatic scaling
- Environment-based configuration

### UI & Styling
- **Radix UI**: Accessible component primitives
- **Tailwind CSS**: Utility-first styling
- **shadcn/ui**: Pre-built component library
- **Lucide React**: Icon library

### Development Tools
- **Replit Integration**: Development environment optimization
- **Cartographer**: Replit-specific tooling for development
- **Runtime Error Overlay**: Enhanced error display

## Deployment Strategy

### Build Process
- **Client Build**: Vite builds React app to `dist/public`
- **Server Build**: esbuild bundles Express server to `dist/index.js`
- **Database Migrations**: Drizzle Kit manages schema changes

### Environment Configuration
- `DATABASE_URL`: PostgreSQL connection string (required)
- `NODE_ENV`: Environment detection (development/production)
- Separate development and production build processes

### Production Considerations
- Static file serving for built client assets
- Express error handling middleware
- Database connection management
- Session storage in PostgreSQL

### Development Features
- Hot reload for both client and server
- TypeScript compilation checking
- Automatic database schema synchronization
- Development-only features (Replit banner, cartographer)

The application is designed to be deployed on platforms like Replit, with built-in support for development tooling and production optimization. The modular architecture allows for easy scaling and maintenance.