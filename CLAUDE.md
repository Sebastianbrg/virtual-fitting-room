# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a multi-platform virtual fitting room solution using camera-based body measurement for accurate body measurements and 3D avatar generation. The project consists of 4 main components:

1. **iOS Scanner App** (`ios-scanner/`): Swift + ARKit app for camera-based body scanning on all iPhone models
2. **Web Platform** (`web-platform/`): React + TypeScript + Babylon.js for 3D avatar visualization
3. **Backend API** (`api/`): Node.js + Express + MongoDB REST API with Redis caching
4. **Shopify Plugin** (`shopify-plugin/`): Shopify app for e-commerce integration

## Development Commands

### API Server (`api/`)
```bash
cd api
npm run dev          # Start development server with nodemon
npm run build        # Compile TypeScript to dist/
npm start            # Run production server from dist/
npm test             # Run Jest tests
npm run lint         # ESLint TypeScript files
npm run type-check   # TypeScript type checking without emit
```

### Web Platform (`web-platform/`)
```bash
cd web-platform
npm run dev          # Start Vite development server (localhost:3000)
npm run build        # Build for production
npm run preview      # Preview production build
npm test             # Run Jest tests
npm run lint         # ESLint React/TypeScript files
npm run type-check   # TypeScript type checking
```

### Shopify Plugin (`shopify-plugin/`)
```bash
cd shopify-plugin
npm run dev          # Start Shopify app development
npm run build        # Build Shopify app
npm run deploy       # Deploy to Shopify Partners
npm run generate     # Generate Shopify app components
npm run preview      # Preview Shopify app
npm run lint         # ESLint files
npm run type-check   # TypeScript type checking
```

### iOS App (`ios-scanner/FittingRoomScanner/`)
```bash
open FittingRoomScanner.xcodeproj  # Open in Xcode
# Build and run works on all iPhone models with camera
```

## Architecture Overview

### Backend API Architecture
- **Entry Point**: `api/src/server.ts` - Express app with middleware setup
- **Routes**: `api/src/routes/` - RESTful endpoints for users, avatars, measurements, clothing, fitting
- **Models**: `api/src/models/` - Mongoose schemas for MongoDB
- **Middleware**: `api/src/middleware/` - Auth, rate limiting, error handling
- **Services**: `api/src/services/` - Business logic layer

### Web Platform Architecture  
- **Entry Point**: `web-platform/src/main.tsx` - React app initialization
- **Main App**: `web-platform/src/App.tsx` - Authentication and clothing loading
- **Components**: `web-platform/src/components/` - React components including FittingRoom
- **Stores**: `web-platform/src/stores/` - Zustand state management
- **API Client**: `web-platform/src/api/` - Axios-based API communication
- **Types**: `web-platform/src/types/` - TypeScript definitions

### Key Technologies
- **3D Rendering**: Babylon.js with Havok physics engine for cloth simulation
- **Body Measurement**: Computer vision-based measurement extraction from camera photos
- **State Management**: Zustand for React state
- **Authentication**: JWT tokens with bcryptjs password hashing
- **Database**: MongoDB with Mongoose ODM + Redis for caching
- **File Storage**: AWS S3 for 3D mesh data
- **Rate Limiting**: rate-limiter-flexible for API protection

### Environment Configuration
The API requires these environment variables (see `api/.env.example`):
- `MONGODB_URI` - MongoDB connection string
- `REDIS_URL` - Redis connection string  
- `JWT_SECRET` - JWT token signing secret
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET` - S3 storage
- `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET` - Shopify integration

### Data Flow
1. **iOS App**: Captures camera images → Analyzes body measurements with computer vision → Uploads to API
2. **API**: Stores encrypted measurements → Generates 3D avatar mesh → Stores in S3
3. **Web Platform**: Loads avatar mesh → Renders in Babylon.js → Simulates clothing fit
4. **Shopify Plugin**: Embeds web widget → Communicates with API → Shows fit recommendations

### Security & Privacy
- Biometric data encrypted with AES-256
- GDPR compliance with data minimization
- Rate limiting on all API endpoints
- CORS and Helmet security middleware
- JWT authentication with refresh tokens

### Testing
- API: Jest unit tests in `api/src/__tests__/`
- Web: Jest + React Testing Library
- Focus on testing business logic in services layer
- Mock external dependencies (MongoDB, Redis, S3)

## Development Guidelines

### Adding New Features
1. **API Changes**: Add routes in `api/src/routes/`, models in `api/src/models/`, business logic in `api/src/services/`
2. **Frontend**: Create components in `web-platform/src/components/`, add to stores if state needed
3. **Shopify**: Follow Shopify App CLI patterns for extensions and admin UI

### Working with 3D Assets
- Avatar meshes stored as encrypted .obj files in S3
- Babylon.js handles loading and rendering
- Physics simulation requires Havok engine initialization
- Use `web-platform/src/utils/babylon.ts` for 3D utilities

### Database Considerations
- User data and avatars have soft delete patterns
- Measurements are encrypted before storage
- Use MongoDB aggregation for complex fitting analytics
- Redis caches frequently accessed avatar data

### Building and Deployment
- API builds to `api/dist/` - deploy with `npm start`
- Web platform builds to `web-platform/dist/` - serve statically
- Shopify app deploys via Shopify CLI to Partners dashboard
- iOS app requires Apple Developer account and device provisioning