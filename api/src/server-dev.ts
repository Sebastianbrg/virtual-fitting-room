import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { rateLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';
import { memoryDb, MockUser, MockAvatar } from './db/memory';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
}));

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000', 'http://localhost:5173'],
  credentials: true,
}));

app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(rateLimiter);

console.log('Using in-memory database for development');

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    database: 'in-memory',
  });
});

// Import and use routes with mock models
import jwt from 'jsonwebtoken';
import Joi from 'joi';

// Auth middleware for development
const authMiddleware = async (req: any, res: any, next: any) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'No token provided'
      });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    const user = memoryDb.findUserById(decoded.id);
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        error: 'User not found or inactive'
      });
    }
    
    req.user = {
      id: user._id,
      email: user.email,
      role: user.role
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: 'Invalid token'
    });
  }
};

// User routes
app.post('/api/v1/users/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required'
      });
    }

    const existingUser = memoryDb.findUserByEmail(email);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'User with this email already exists'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = memoryDb.createUser({
      email,
      password: hashedPassword,
      role: 'user',
      isActive: true,
      profile: {
        firstName,
        lastName,
        preferences: {
          units: 'metric',
          privacy: {
            shareData: false,
            analytics: true
          }
        }
      }
    });

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    const { password: _, ...userResponse } = user;

    res.status(201).json({
      success: true,
      data: {
        user: userResponse,
        token
      },
      message: 'User registered successfully'
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to register user'
    });
  }
});

app.post('/api/v1/users/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required'
      });
    }

    const user = memoryDb.findUserByEmail(email);
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }

    user.lastLogin = new Date();
    memoryDb.updateUser(user._id, user);

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    const { password: _, ...userResponse } = user;

    res.json({
      success: true,
      data: {
        user: userResponse,
        token
      },
      message: 'Login successful'
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to login'
    });
  }
});

// Avatar routes
app.post('/api/v1/avatars', authMiddleware, async (req, res) => {
  try {
    const { measurements, privacy, metadata } = req.body;
    const userId = req.user.id;

    if (!measurements) {
      return res.status(400).json({
        success: false,
        error: 'Measurements are required'
      });
    }

    const avatar = memoryDb.createAvatar({
      userId,
      measurements: {
        ...measurements,
        timestamp: new Date(),
        scanId: measurements.scanId || `scan_${Date.now()}`
      },
      privacy: privacy || { shareData: false, analytics: true },
      metadata: metadata || { scanMethod: 'manual' },
      isActive: true,
    });

    res.status(201).json({
      success: true,
      data: avatar,
      message: 'Avatar created successfully'
    });
  } catch (error) {
    console.error('Error creating avatar:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create avatar'
    });
  }
});

app.get('/api/v1/avatars/active', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const avatar = memoryDb.findActiveAvatarByUserId(userId);

    if (!avatar) {
      return res.status(404).json({
        success: false,
        error: 'No active avatar found'
      });
    }

    res.json({
      success: true,
      data: avatar
    });
  } catch (error) {
    console.error('Error fetching active avatar:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch active avatar'
    });
  }
});

app.get('/api/v1/avatars', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const avatars = memoryDb.findAvatarsByUserId(userId);

    res.json({
      success: true,
      data: {
        avatars,
        pagination: {
          page: 1,
          limit: 10,
          total: avatars.length,
          pages: Math.ceil(avatars.length / 10)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching avatars:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch avatars'
    });
  }
});

// Measurements routes
app.get('/api/v1/measurements', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const avatar = memoryDb.findActiveAvatarByUserId(userId);

    if (!avatar) {
      return res.status(404).json({
        success: false,
        error: 'No active avatar found'
      });
    }

    res.json({
      success: true,
      data: avatar.measurements
    });
  } catch (error) {
    console.error('Error fetching measurements:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch measurements'
    });
  }
});

app.put('/api/v1/measurements', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const updates = req.body;

    const avatar = memoryDb.findActiveAvatarByUserId(userId);
    if (!avatar) {
      return res.status(404).json({
        success: false,
        error: 'No active avatar found'
      });
    }

    // Update measurements
    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        avatar.measurements[key] = updates[key];
      }
    });

    avatar.measurements.timestamp = new Date();
    memoryDb.updateAvatar(avatar._id, avatar);

    res.json({
      success: true,
      data: avatar.measurements,
      message: 'Measurements updated successfully'
    });
  } catch (error) {
    console.error('Error updating measurements:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update measurements'
    });
  }
});

// Clothing routes
const mockClothingItems = [
  {
    id: 'shirt-001',
    name: 'Classic Cotton T-Shirt',
    brand: 'FashionCo',
    category: 'shirt',
    sizes: [
      { size: 'S', measurements: { chest: 86, waist: 74, length: 66 }, fit: 'regular' },
      { size: 'M', measurements: { chest: 91, waist: 79, length: 69 }, fit: 'regular' },
      { size: 'L', measurements: { chest: 96, waist: 84, length: 72 }, fit: 'regular' },
      { size: 'XL', measurements: { chest: 101, waist: 89, length: 75 }, fit: 'regular' }
    ],
    meshUrl: '/assets/meshes/tshirt.glb',
    textureUrl: '/assets/textures/cotton-white.jpg',
    price: 29.99,
    description: 'Comfortable cotton t-shirt perfect for everyday wear'
  },
  {
    id: 'jeans-001',
    name: 'Slim Fit Denim Jeans',
    brand: 'DenimPro',
    category: 'pants',
    sizes: [
      { size: '30', measurements: { waist: 76, hips: 94, length: 107 }, fit: 'tight' },
      { size: '32', measurements: { waist: 81, hips: 99, length: 107 }, fit: 'tight' },
      { size: '34', measurements: { waist: 86, hips: 104, length: 107 }, fit: 'tight' },
      { size: '36', measurements: { waist: 91, hips: 109, length: 107 }, fit: 'tight' }
    ],
    meshUrl: '/assets/meshes/jeans.glb',
    textureUrl: '/assets/textures/denim-blue.jpg',
    price: 79.99,
    description: 'Classic slim-fit jeans with premium denim'
  }
];

app.get('/api/v1/clothing', (req, res) => {
  res.json({
    success: true,
    data: {
      items: mockClothingItems,
      pagination: { page: 1, limit: 10, total: mockClothingItems.length, pages: 1 }
    }
  });
});

app.get('/api/v1/clothing/:id', (req, res) => {
  const item = mockClothingItems.find(item => item.id === req.params.id);
  if (!item) {
    return res.status(404).json({ success: false, error: 'Clothing item not found' });
  }
  res.json({ success: true, data: item });
});

// Fitting routes
app.post('/api/v1/fitting/analyze', authMiddleware, async (req, res) => {
  try {
    const { clothingItemId } = req.body;
    const userId = req.user.id;

    const avatar = memoryDb.findActiveAvatarByUserId(userId);
    if (!avatar) {
      return res.status(404).json({ success: false, error: 'Avatar not found' });
    }

    const clothingItem = mockClothingItems.find(item => item.id === clothingItemId);
    if (!clothingItem) {
      return res.status(404).json({ success: false, error: 'Clothing item not found' });
    }

    // Simple fit analysis
    const measurements = avatar.measurements;
    let bestSize = clothingItem.sizes[0];
    let smallestDifference = Infinity;

    for (const size of clothingItem.sizes) {
      let difference = 0;
      if (clothingItem.category === 'shirt') {
        difference = Math.abs(size.measurements.chest - measurements.chest);
      } else if (clothingItem.category === 'pants') {
        difference = Math.abs(size.measurements.waist - measurements.waist);
      }

      if (difference < smallestDifference) {
        smallestDifference = difference;
        bestSize = size;
      }
    }

    const fitQuality = smallestDifference < 2 ? 'excellent' :
                      smallestDifference < 5 ? 'good' :
                      smallestDifference < 10 ? 'fair' : 'poor';

    const result = {
      clothingItemId,
      avatarId: avatar._id,
      recommendedSize: bestSize.size,
      fitQuality,
      issues: smallestDifference > 5 ? [{
        type: 'size_mismatch',
        severity: 'moderate',
        bodyPart: clothingItem.category === 'shirt' ? 'chest' : 'waist',
        description: `Size may not be optimal for your measurements`
      }] : [],
      confidence: smallestDifference < 2 ? 0.95 : 
                   smallestDifference < 5 ? 0.85 : 
                   smallestDifference < 10 ? 0.70 : 0.50
    };

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error analyzing fit:', error);
    res.status(500).json({ success: false, error: 'Failed to analyze fit' });
  }
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 Virtual Fitting Room API server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`💾 Database: In-memory (development mode)`);
  console.log(`🔒 CORS enabled for: ${process.env.ALLOWED_ORIGINS || 'http://localhost:3000,http://localhost:5173'}`);
});

export default app;