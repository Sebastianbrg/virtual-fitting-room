# Developer Guide

## Overview

This guide provides comprehensive information for developers working on the Virtual Fitting Room platform. It covers development environment setup, coding standards, testing practices, contribution workflows, and best practices for building and maintaining the system.

## Development Environment Setup

### Prerequisites

**Required Software**:
- Node.js 18+ LTS
- npm 8+ or Yarn 1.22+
- Git 2.30+
- MongoDB 6.0+ (optional, uses in-memory fallback)
- Docker & Docker Compose (recommended)

**Development Tools**:
- Visual Studio Code (recommended IDE)
- Postman or Insomnia (API testing)
- MongoDB Compass (database GUI)
- Redis Desktop Manager (cache management)

**Hardware Requirements**:
- 8GB RAM minimum (16GB recommended)
- 10GB free disk space
- Modern CPU with 4+ cores
- Graphics card with WebGL2 support

### IDE Setup

**Visual Studio Code Extensions**:
```json
{
  "recommendations": [
    "ms-vscode.vscode-typescript-next",
    "bradlc.vscode-tailwindcss",
    "esbenp.prettier-vscode",
    "ms-vscode.vscode-eslint",
    "formulahendry.auto-rename-tag",
    "christian-kohler.path-intellisense",
    "ms-vscode.vscode-json",
    "redhat.vscode-yaml",
    "ms-python.python",
    "ms-toolsai.jupyter"
  ]
}
```

**VS Code Settings** (`.vscode/settings.json`):
```json
{
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.preferences.importModuleSpecifier": "relative",
  "emmet.includeLanguages": {
    "javascript": "javascriptreact"
  },
  "tailwindCSS.experimental.classRegex": [
    "class:\\s*?[\"'`]([^\"'`]*).*?[\"'`]",
    "className\\s*:\\s*[\"'`]([^\"'`]*)[\"'`]"
  ]
}
```

### Local Development Setup

**1. Repository Setup**:
```bash
# Clone the repository
git clone https://github.com/your-org/virtual-fitting-room.git
cd virtual-fitting-room

# Install root dependencies
npm install

# Install all workspace dependencies
npm run install:all

# Copy environment files
cp api/.env.example api/.env
cp web-platform/.env.example web-platform/.env
```

**2. Environment Configuration**:

**API Environment** (`api/.env`):
```env
# Server
NODE_ENV=development
PORT=3002
HOST=localhost

# Database (optional)
MONGODB_URI=mongodb://localhost:27017/vfr_dev
REDIS_URL=redis://localhost:6379

# Security
JWT_SECRET=dev-secret-key-change-in-production
BCRYPT_ROUNDS=10

# Features
ENABLE_CORS=true
ENABLE_LOGGING=true
ENABLE_RATE_LIMITING=false

# External Services (optional)
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
AWS_REGION=us-east-1
```

**Web Platform Environment** (`web-platform/.env`):
```env
# API Configuration
VITE_API_URL=http://localhost:3002
VITE_API_TIMEOUT=30000

# Development Features
VITE_ENABLE_DEV_TOOLS=true
VITE_DEBUG_MODE=true
VITE_HOT_RELOAD=true

# 3D Engine
VITE_ENABLE_PHYSICS=true
VITE_DEBUG_3D=true
VITE_LOD_ENABLED=false

# Analytics (development)
VITE_ENABLE_ANALYTICS=false
VITE_LOG_LEVEL=debug
```

**3. Start Development Servers**:
```bash
# Option 1: Start all services
npm run dev

# Option 2: Start services individually
npm run dev:api     # API server on port 3002
npm run dev:web     # Web platform on port 3000
npm run dev:ios     # iOS simulator (requires Xcode)

# Option 3: Docker development
docker-compose -f docker-compose.dev.yml up
```

## Project Structure & Architecture

### Monorepo Organization

```
virtual-fitting-room/
├── api/                    # Backend API server
│   ├── src/
│   │   ├── routes/         # Express routes
│   │   ├── models/         # Data models
│   │   ├── services/       # Business logic
│   │   ├── middleware/     # Express middleware
│   │   └── utils/          # Helper functions
│   ├── tests/              # API tests
│   ├── package.json
│   └── Dockerfile
├── web-platform/           # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── stores/         # State management
│   │   ├── utils/          # Helper functions
│   │   ├── types/          # TypeScript definitions
│   │   └── api/            # API client
│   ├── public/             # Static assets
│   ├── tests/              # Frontend tests
│   ├── package.json
│   └── Dockerfile
├── ios-scanner/            # iOS LiDAR app
│   ├── VirtualFittingRoom/
│   ├── VirtualFittingRoom.xcodeproj
│   └── Tests/
├── shopify-plugin/         # E-commerce integration
│   ├── src/
│   └── package.json
├── docs/                   # Documentation
├── scripts/                # Build and deployment scripts
├── .github/                # GitHub workflows
├── docker-compose.yml      # Production containers
├── docker-compose.dev.yml  # Development containers
└── package.json            # Workspace configuration
```

### Code Organization Principles

**1. Feature-Based Structure**:
```
src/
├── features/
│   ├── authentication/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types.ts
│   ├── avatar/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── types.ts
│   └── fitting/
│       ├── components/
│       ├── hooks/
│       ├── services/
│       └── types.ts
├── shared/
│   ├── components/
│   ├── hooks/
│   ├── utils/
│   └── types/
└── app/
```

**2. Separation of Concerns**:
- **Components**: Pure UI components with minimal business logic
- **Hooks**: Reusable state logic and side effects
- **Services**: API calls and external integrations
- **Utils**: Pure functions and helpers
- **Types**: TypeScript type definitions

## Coding Standards

### TypeScript Guidelines

**1. Type Definitions**:
```typescript
// Use interfaces for object shapes
interface User {
  readonly id: string;
  email: string;
  firstName: string;
  lastName: string;
  createdAt: Date;
  updatedAt: Date;
}

// Use types for unions and computed types
type UserStatus = 'active' | 'inactive' | 'pending';
type UserWithStatus = User & { status: UserStatus };

// Use enums for constants
enum ClothingCategory {
  SHIRT = 'shirt',
  PANTS = 'pants',
  DRESS = 'dress',
  JACKET = 'jacket'
}
```

**2. Function Signatures**:
```typescript
// Use explicit return types for public APIs
export function calculateBMI(height: number, weight: number): number {
  return weight / (height / 100) ** 2;
}

// Use generic constraints
export function updateEntity<T extends { id: string }>(
  entity: T, 
  updates: Partial<Omit<T, 'id'>>
): T {
  return { ...entity, ...updates };
}

// Use async/await with proper error handling
export async function fetchUserData(id: string): Promise<User> {
  try {
    const response = await api.get(`/users/${id}`);
    return response.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw new UserNotFoundError(`User ${id} not found`);
    }
    throw error;
  }
}
```

**3. React Component Patterns**:
```typescript
// Props interface
interface MeasurementSliderProps {
  measurement: MeasurementConfig;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
}

// Component with proper typing
export const MeasurementSlider: React.FC<MeasurementSliderProps> = ({
  measurement,
  value,
  onChange,
  disabled = false,
  className = ''
}) => {
  const handleChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = Number(event.target.value);
    onChange(newValue);
  }, [onChange]);

  return (
    <div className={cn('measurement-slider', className)}>
      <label htmlFor={measurement.id}>
        {measurement.label}: {value} {measurement.unit}
      </label>
      <input
        id={measurement.id}
        type="range"
        min={measurement.min}
        max={measurement.max}
        step={measurement.step}
        value={value}
        onChange={handleChange}
        disabled={disabled}
        className="slider"
      />
    </div>
  );
};
```

### JavaScript/Node.js Standards

**1. Async Programming**:
```javascript
// Use async/await over Promises.then()
const processUserData = async (userId) => {
  try {
    const user = await User.findById(userId);
    const profile = await UserProfile.findOne({ userId });
    const measurements = await Measurements.findOne({ userId });
    
    return {
      user: user.toJSON(),
      profile: profile?.toJSON(),
      measurements: measurements?.toJSON()
    };
  } catch (error) {
    logger.error('Error processing user data:', error);
    throw new ProcessingError('Failed to process user data');
  }
};

// Use Promise.all for parallel operations
const loadUserDashboard = async (userId) => {
  const [user, avatars, recentActivity] = await Promise.all([
    User.findById(userId),
    Avatar.find({ userId }).limit(5),
    Activity.find({ userId }).sort({ createdAt: -1 }).limit(10)
  ]);
  
  return { user, avatars, recentActivity };
};
```

**2. Error Handling**:
```javascript
// Custom error classes
class ValidationError extends Error {
  constructor(message, field) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
    this.statusCode = 400;
  }
}

class NotFoundError extends Error {
  constructor(resource, id) {
    super(`${resource} with id ${id} not found`);
    this.name = 'NotFoundError';
    this.statusCode = 404;
  }
}

// Error handling middleware
const errorHandler = (error, req, res, next) => {
  logger.error('API Error:', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    userId: req.user?.id
  });

  if (error instanceof ValidationError) {
    return res.status(400).json({
      success: false,
      error: error.message,
      field: error.field
    });
  }

  if (error instanceof NotFoundError) {
    return res.status(404).json({
      success: false,
      error: error.message
    });
  }

  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
};
```

### CSS/Styling Guidelines

**1. TailwindCSS Patterns**:
```tsx
// Component-specific styles
const buttonVariants = {
  primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500',
  secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300 focus:ring-gray-500',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500'
};

const Button: React.FC<ButtonProps> = ({ variant = 'primary', size = 'md', ...props }) => {
  const baseStyles = 'inline-flex items-center justify-center rounded-md font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2';
  const sizeStyles = {
    sm: 'px-3 py-2 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  };
  
  return (
    <button 
      className={cn(baseStyles, buttonVariants[variant], sizeStyles[size])}
      {...props}
    />
  );
};
```

**2. Responsive Design**:
```tsx
// Mobile-first responsive classes
<div className="
  grid grid-cols-1 gap-4
  sm:grid-cols-2 sm:gap-6
  lg:grid-cols-3 lg:gap-8
  xl:grid-cols-4
">
  {/* Content */}
</div>

// Responsive typography
<h1 className="
  text-2xl font-bold
  sm:text-3xl
  lg:text-4xl
  xl:text-5xl
">
  Virtual Fitting Room
</h1>
```

## Testing Strategy

### Unit Testing

**1. Jest Configuration** (`jest.config.js`):
```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
  moduleNameMapping: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@components/(.*)$': '<rootDir>/src/components/$1',
    '^@utils/(.*)$': '<rootDir>/src/utils/$1'
  },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/test/**/*',
    '!src/**/*.stories.tsx'
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  }
};
```

**2. React Component Testing**:
```typescript
// MeasurementSlider.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { MeasurementSlider } from './MeasurementSlider';

describe('MeasurementSlider', () => {
  const mockMeasurement = {
    id: 'height',
    label: 'Height',
    min: 140,
    max: 220,
    step: 1,
    unit: 'cm'
  };

  it('renders with correct initial value', () => {
    render(
      <MeasurementSlider 
        measurement={mockMeasurement}
        value={175}
        onChange={jest.fn()}
      />
    );

    expect(screen.getByLabelText(/height/i)).toHaveValue('175');
    expect(screen.getByText('175 cm')).toBeInTheDocument();
  });

  it('calls onChange when value changes', () => {
    const mockOnChange = jest.fn();
    
    render(
      <MeasurementSlider 
        measurement={mockMeasurement}
        value={175}
        onChange={mockOnChange}
      />
    );

    const slider = screen.getByLabelText(/height/i);
    fireEvent.change(slider, { target: { value: '180' } });

    expect(mockOnChange).toHaveBeenCalledWith(180);
  });

  it('disables slider when disabled prop is true', () => {
    render(
      <MeasurementSlider 
        measurement={mockMeasurement}
        value={175}
        onChange={jest.fn()}
        disabled
      />
    );

    expect(screen.getByLabelText(/height/i)).toBeDisabled();
  });
});
```

**3. API Testing**:
```typescript
// avatarService.test.ts
import { avatarService } from './avatarService';
import { apiClient } from '../api/client';

jest.mock('../api/client');
const mockApiClient = apiClient as jest.Mocked<typeof apiClient>;

describe('AvatarService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createAvatar', () => {
    it('creates avatar with valid measurements', async () => {
      const measurements = {
        height: 175,
        chest: 95,
        waist: 85,
        hips: 100
      };

      const mockResponse = {
        id: 'avatar-123',
        userId: 'user-456',
        measurements,
        isActive: true
      };

      mockApiClient.post.mockResolvedValue({ data: mockResponse });

      const result = await avatarService.createAvatar(measurements);

      expect(mockApiClient.post).toHaveBeenCalledWith('/avatars', {
        measurements
      });
      expect(result).toEqual(mockResponse);
    });

    it('throws error for invalid measurements', async () => {
      const invalidMeasurements = {
        height: -10, // Invalid
        chest: 95,
        waist: 85,
        hips: 100
      };

      await expect(
        avatarService.createAvatar(invalidMeasurements)
      ).rejects.toThrow('Invalid measurements');
    });
  });
});
```

### Integration Testing

**1. API Integration Tests**:
```typescript
// api.integration.test.ts
import request from 'supertest';
import app from '../app';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

describe('Avatar API Integration', () => {
  let mongoServer: MongoMemoryServer;
  let authToken: string;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    // Create test user and get auth token
    const userResponse = await request(app)
      .post('/api/v1/users/register')
      .send({
        email: 'test@example.com',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User'
      });

    authToken = userResponse.body.data.token;
  });

  it('creates avatar successfully', async () => {
    const measurements = {
      height: 175,
      chest: 95,
      waist: 85,
      hips: 100,
      shoulderWidth: 45,
      armLength: 65,
      legLength: 90
    };

    const response = await request(app)
      .post('/api/v1/avatars')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ measurements })
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data.measurements).toMatchObject(measurements);
    expect(response.body.data.isActive).toBe(true);
  });

  it('returns 401 without auth token', async () => {
    await request(app)
      .post('/api/v1/avatars')
      .send({ measurements: {} })
      .expect(401);
  });
});
```

### End-to-End Testing

**1. Playwright Configuration** (`playwright.config.ts`):
```typescript
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] }
    }
  ],
  webServer: {
    command: 'npm run dev',
    port: 3000,
    reuseExistingServer: !process.env.CI
  }
});
```

**2. E2E Test Example**:
```typescript
// fitting-room.e2e.test.ts
import { test, expect } from '@playwright/test';

test.describe('Virtual Fitting Room', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    
    // Login
    await page.fill('[data-testid="email-input"]', 'test@example.com');
    await page.fill('[data-testid="password-input"]', 'password123');
    await page.click('[data-testid="login-button"]');
    
    // Wait for fitting room to load
    await expect(page.locator('[data-testid="fitting-room"]')).toBeVisible();
  });

  test('should create default avatar', async ({ page }) => {
    // Check if no avatar message is shown
    await expect(page.locator('text=No Avatar Available')).toBeVisible();
    
    // Click create default avatar
    await page.click('[data-testid="create-default-avatar"]');
    
    // Wait for 3D viewer to load
    await expect(page.locator('[data-testid="babylon-viewer"]')).toBeVisible();
    
    // Verify measurements are displayed
    await expect(page.locator('[data-testid="height-slider"]')).toBeVisible();
    await expect(page.locator('[data-testid="chest-slider"]')).toBeVisible();
  });

  test('should select clothing item and show fit analysis', async ({ page }) => {
    // Create avatar first
    await page.click('[data-testid="create-default-avatar"]');
    
    // Select a clothing item
    await page.click('[data-testid="clothing-item-shirt-001"]');
    
    // Wait for fit analysis
    await expect(page.locator('[data-testid="fit-analysis"]')).toBeVisible();
    
    // Verify analysis results
    await expect(page.locator('[data-testid="recommended-size"]')).toBeVisible();
    await expect(page.locator('[data-testid="fit-quality"]')).toBeVisible();
    await expect(page.locator('[data-testid="confidence-score"]')).toBeVisible();
  });

  test('should adjust measurements and update avatar', async ({ page }) => {
    await page.click('[data-testid="create-default-avatar"]');
    
    // Get initial height value
    const heightSlider = page.locator('[data-testid="height-slider"]');
    const initialValue = await heightSlider.inputValue();
    
    // Adjust height
    await heightSlider.fill('180');
    
    // Wait for avatar update
    await page.waitForTimeout(1000);
    
    // Verify height was updated
    const newValue = await heightSlider.inputValue();
    expect(newValue).toBe('180');
    expect(newValue).not.toBe(initialValue);
  });
});
```

## Git Workflow

### Branch Strategy

**Branch Types**:
- `main` - Production-ready code
- `develop` - Integration branch for features
- `feature/*` - New features
- `bugfix/*` - Bug fixes
- `hotfix/*` - Critical production fixes
- `release/*` - Release preparation

**Branch Naming**:
```bash
feature/avatar-mesh-generation
feature/lidar-integration
bugfix/measurement-validation
hotfix/security-vulnerability
release/v2.1.0
```

### Commit Convention

**Commit Message Format**:
```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types**:
- `feat` - New feature
- `fix` - Bug fix
- `docs` - Documentation
- `style` - Code style changes
- `refactor` - Code refactoring
- `test` - Adding tests
- `chore` - Build/tool changes

**Examples**:
```bash
feat(avatar): add procedural mesh generation
fix(api): resolve avatar creation validation error
docs(readme): update installation instructions
style(components): format code with prettier
refactor(services): extract measurement calculation logic
test(avatar): add unit tests for measurement extraction
chore(deps): update babylon.js to v6.35.0
```

### Pull Request Process

**1. Create Feature Branch**:
```bash
git checkout -b feature/clothing-physics-simulation
```

**2. Develop and Commit**:
```bash
git add .
git commit -m "feat(physics): implement cloth simulation with Havok"
git push origin feature/clothing-physics-simulation
```

**3. Pull Request Template**:
```markdown
## Description
Brief description of the changes made.

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] E2E tests added/updated
- [ ] Manual testing completed

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Comments added for complex logic
- [ ] Documentation updated
- [ ] No console.log statements left
- [ ] Performance impact considered

## Screenshots (if applicable)
Add screenshots or GIFs demonstrating the changes.

## Related Issues
Closes #123
Related to #456
```

**4. Code Review Process**:
- At least 2 reviewers required
- All CI checks must pass
- No merge conflicts
- Documentation updated if needed

## Performance Guidelines

### Frontend Performance

**1. React Optimization**:
```typescript
// Use React.memo for pure components
const MeasurementCard = React.memo<MeasurementCardProps>(({ measurement }) => {
  return (
    <div className="measurement-card">
      {/* Component content */}
    </div>
  );
});

// Use useMemo for expensive calculations
const FittingRoom: React.FC = () => {
  const { measurements } = useAvatarStore();
  
  const avatarMesh = useMemo(() => {
    if (!measurements) return null;
    return generateAvatarMesh(measurements);
  }, [measurements]);
  
  return <BabylonViewer mesh={avatarMesh} />;
};

// Use useCallback for stable function references
const MeasurementControls: React.FC = () => {
  const updateMeasurement = useAvatarStore(state => state.updateMeasurement);
  
  const handleSliderChange = useCallback((id: string, value: number) => {
    updateMeasurement(id, value);
  }, [updateMeasurement]);
  
  return (
    <div>
      {measurements.map(measurement => (
        <Slider
          key={measurement.id}
          onChange={(value) => handleSliderChange(measurement.id, value)}
        />
      ))}
    </div>
  );
};
```

**2. 3D Performance**:
```typescript
// Implement Level of Detail (LOD)
class LODManager {
  updateLOD(camera: Camera, meshes: Mesh[]) {
    meshes.forEach(mesh => {
      const distance = Vector3.Distance(camera.position, mesh.position);
      
      if (distance > 100) {
        mesh.material = this.lowDetailMaterial;
        mesh.simplify(0.5); // Reduce polygon count
      } else if (distance > 50) {
        mesh.material = this.mediumDetailMaterial;
        mesh.simplify(0.75);
      } else {
        mesh.material = this.highDetailMaterial;
        mesh.simplify(1.0);
      }
    });
  }
}

// Optimize texture loading
const loadTextureOptimized = (url: string): Promise<Texture> => {
  return new Promise((resolve, reject) => {
    const texture = new Texture(url, scene, undefined, undefined, undefined, () => {
      // Enable compression
      texture.format = Engine.TEXTUREFORMAT_RGB;
      texture.generateMipMaps = true;
      resolve(texture);
    }, reject);
  });
};

// Use instanced rendering for repeated objects
const createInstancedMeshes = (baseMesh: Mesh, positions: Vector3[]) => {
  const instances = positions.map((position, index) => {
    const instance = baseMesh.createInstance(`instance_${index}`);
    instance.position = position;
    return instance;
  });
  
  return instances;
};
```

### Backend Performance

**1. Database Optimization**:
```javascript
// Use indexes for frequent queries
const createIndexes = async () => {
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('avatars').createIndex({ userId: 1, isActive: 1 });
  await db.collection('measurements').createIndex({ userId: 1, timestamp: -1 });
  
  // Compound index for complex queries
  await db.collection('fittingResults').createIndex({
    userId: 1,
    clothingItemId: 1,
    timestamp: -1
  });
};

// Use aggregation pipelines for complex queries
const getUserDashboardData = async (userId) => {
  return await db.collection('users').aggregate([
    { $match: { _id: new ObjectId(userId) } },
    {
      $lookup: {
        from: 'avatars',
        localField: '_id',
        foreignField: 'userId',
        as: 'avatars'
      }
    },
    {
      $lookup: {
        from: 'fittingResults',
        let: { userId: '$_id' },
        pipeline: [
          { $match: { $expr: { $eq: ['$userId', '$$userId'] } } },
          { $sort: { timestamp: -1 } },
          { $limit: 10 }
        ],
        as: 'recentFittings'
      }
    }
  ]).toArray();
};
```

**2. Caching Strategies**:
```javascript
const Redis = require('redis');
const redis = Redis.createClient();

// Cache user avatars
const getCachedAvatar = async (userId) => {
  const cacheKey = `avatar:${userId}`;
  const cached = await redis.get(cacheKey);
  
  if (cached) {
    return JSON.parse(cached);
  }
  
  const avatar = await Avatar.findOne({ userId, isActive: true });
  if (avatar) {
    await redis.setex(cacheKey, 3600, JSON.stringify(avatar)); // 1 hour TTL
  }
  
  return avatar;
};

// Cache fit analysis results
const getCachedFitAnalysis = async (avatarId, clothingItemId) => {
  const cacheKey = `fit:${avatarId}:${clothingItemId}`;
  const cached = await redis.get(cacheKey);
  
  if (cached) {
    return JSON.parse(cached);
  }
  
  const analysis = await analyzeClothingFit(avatarId, clothingItemId);
  await redis.setex(cacheKey, 1800, JSON.stringify(analysis)); // 30 minutes TTL
  
  return analysis;
};
```

## Security Best Practices

### Input Validation

```javascript
const Joi = require('joi');

// Validation schemas
const measurementSchema = Joi.object({
  height: Joi.number().min(120).max(250).required(),
  chest: Joi.number().min(60).max(150).required(),
  waist: Joi.number().min(50).max(140).required(),
  hips: Joi.number().min(60).max(160).required(),
  shoulderWidth: Joi.number().min(25).max(70).required(),
  armLength: Joi.number().min(40).max(80).required(),
  legLength: Joi.number().min(60).max(120).required()
});

// Validation middleware
const validateMeasurements = (req, res, next) => {
  const { error, value } = measurementSchema.validate(req.body.measurements);
  
  if (error) {
    return res.status(400).json({
      success: false,
      error: 'Invalid measurements',
      details: error.details
    });
  }
  
  req.body.measurements = value;
  next();
};

// SQL injection prevention with parameterized queries
const getUserById = async (id) => {
  // Good: Parameterized query
  const user = await db.query('SELECT * FROM users WHERE id = ?', [id]);
  return user;
  
  // Bad: String concatenation
  // const user = await db.query(`SELECT * FROM users WHERE id = ${id}`);
};
```

### Authentication Security

```javascript
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');

// Secure password hashing
const hashPassword = async (password) => {
  const saltRounds = 12; // Increase for better security
  return await bcrypt.hash(password, saltRounds);
};

// JWT token generation with expiration
const generateToken = (user) => {
  return jwt.sign(
    { 
      id: user.id, 
      email: user.email,
      role: user.role 
    },
    process.env.JWT_SECRET,
    { 
      expiresIn: '24h',
      issuer: 'virtual-fitting-room',
      audience: 'vfr-users'
    }
  );
};

// Rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: 'Too many login attempts',
  standardHeaders: true,
  legacyHeaders: false
});

app.use('/api/v1/users/login', authLimiter);
```

## Debugging & Troubleshooting

### Development Debugging

**1. VS Code Debug Configuration** (`.vscode/launch.json`):
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug API Server",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/api/src/server.js",
      "env": {
        "NODE_ENV": "development",
        "DEBUG": "vfr:*"
      },
      "console": "integratedTerminal",
      "restart": true,
      "runtimeExecutable": "nodemon",
      "runtimeArgs": ["--exec"]
    },
    {
      "name": "Debug React App",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/web-platform/node_modules/.bin/vite",
      "args": ["dev"],
      "cwd": "${workspaceFolder}/web-platform",
      "console": "integratedTerminal"
    }
  ]
}
```

**2. Logging Configuration**:
```javascript
// logger.js
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'vfr-api' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

module.exports = logger;
```

**3. Frontend Debugging Tools**:
```typescript
// React DevTools integration
if (process.env.NODE_ENV === 'development') {
  // Enable React DevTools
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__?.onCommitFiberRoot = (id, root) => {
    console.log('React render:', id, root);
  };
}

// Redux DevTools for Zustand
const useAvatarStore = create(
  devtools(
    (set, get) => ({
      // Store implementation
    }),
    { name: 'avatar-store' }
  )
);

// Performance monitoring
const PerformanceMonitor: React.FC = ({ children }) => {
  useEffect(() => {
    const observer = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        if (entry.entryType === 'measure') {
          console.log(`${entry.name}: ${entry.duration}ms`);
        }
      });
    });
    
    observer.observe({ entryTypes: ['measure', 'navigation'] });
    
    return () => observer.disconnect();
  }, []);
  
  return <>{children}</>;
};
```

### Production Monitoring

**1. Error Tracking**:
```javascript
// Sentry integration
const Sentry = require('@sentry/node');

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0
});

// Custom error tracking
const trackError = (error, context = {}) => {
  Sentry.withScope((scope) => {
    scope.setContext('additional_info', context);
    Sentry.captureException(error);
  });
};

// Performance tracking
const trackPerformance = (operation, duration, metadata = {}) => {
  Sentry.addBreadcrumb({
    message: `${operation} completed`,
    level: 'info',
    data: {
      duration,
      ...metadata
    }
  });
};
```

**2. Health Checks**:
```javascript
// Comprehensive health check
const healthCheck = async () => {
  const checks = {
    database: false,
    redis: false,
    externalAPI: false,
    fileSystem: false
  };
  
  try {
    // Database check
    await mongoose.connection.db.admin().ping();
    checks.database = true;
  } catch (error) {
    logger.error('Database health check failed:', error);
  }
  
  try {
    // Redis check
    await redis.ping();
    checks.redis = true;
  } catch (error) {
    logger.error('Redis health check failed:', error);
  }
  
  try {
    // External API check
    await axios.get('https://api.external-service.com/health', { timeout: 5000 });
    checks.externalAPI = true;
  } catch (error) {
    logger.error('External API health check failed:', error);
  }
  
  const overall = Object.values(checks).every(Boolean);
  
  return {
    status: overall ? 'healthy' : 'unhealthy',
    checks,
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  };
};
```

## Contributing Guidelines

### Getting Started

1. **Fork the repository**
2. **Create a feature branch** from `develop`
3. **Make your changes** following coding standards
4. **Add tests** for new functionality
5. **Run the test suite** to ensure nothing breaks
6. **Update documentation** if needed
7. **Submit a pull request**

### Code Review Checklist

**For Reviewers**:
- [ ] Code follows established patterns
- [ ] Tests are comprehensive and passing
- [ ] Performance impact is acceptable
- [ ] Security considerations are addressed
- [ ] Documentation is updated
- [ ] Breaking changes are documented
- [ ] Error handling is appropriate

### Release Process

1. **Create release branch** from `develop`
2. **Update version numbers** in package.json files
3. **Update CHANGELOG.md** with new features and fixes
4. **Run full test suite** including E2E tests
5. **Create release PR** to `main`
6. **Merge after approval** and tag the release
7. **Deploy to production** using CI/CD pipeline
8. **Monitor** deployment and rollback if issues arise

---

This development guide provides a comprehensive foundation for contributing to the Virtual Fitting Room platform. For additional information, see the [Architecture Documentation](ARCHITECTURE.md) and [API Documentation](API.md).