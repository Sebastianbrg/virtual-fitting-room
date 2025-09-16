const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3002;

// In-memory storage for development
const users = [];
const avatars = [];
let nextId = 1;

app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3003', 'http://localhost:3004', 'http://localhost:5173'],
  credentials: true,
}));

app.use(express.json());

// Simple rate limiting
const requestCounts = new Map();
setInterval(() => requestCounts.clear(), 60000); // Reset every minute

const rateLimit = (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  const count = requestCounts.get(ip) || 0;
  if (count > 100) {
    return res.status(429).json({ error: 'Too many requests' });
  }
  requestCounts.set(ip, count + 1);
  next();
};

app.use(rateLimit);

// Auth middleware
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ success: false, error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = users.find(u => u.id === decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, error: 'User not found' });
    }
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Invalid token' });
  }
};

// Mock clothing data
const mockClothing = [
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
    textureUrl: '/assets/textures/cotton-white.svg',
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
    textureUrl: '/assets/textures/denim-blue.svg',
    price: 79.99,
    description: 'Classic slim-fit jeans with premium denim'
  },
  {
    id: 'dress-001',
    name: 'Summer Floral Dress',
    brand: 'SummerStyle',
    category: 'dress',
    sizes: [
      { size: 'XS', measurements: { chest: 81, waist: 66, hips: 91, length: 91 }, fit: 'regular' },
      { size: 'S', measurements: { chest: 86, waist: 71, hips: 96, length: 94 }, fit: 'regular' },
      { size: 'M', measurements: { chest: 91, waist: 76, hips: 101, length: 97 }, fit: 'regular' },
      { size: 'L', measurements: { chest: 96, waist: 81, hips: 106, length: 100 }, fit: 'regular' }
    ],
    meshUrl: '/assets/meshes/dress.glb',
    textureUrl: '/assets/textures/floral-pattern.svg',
    price: 89.99,
    description: 'Light and breezy summer dress with floral pattern'
  }
];

// Routes
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    database: 'in-memory',
    environment: 'development',
    users: users.length,
    avatars: avatars.length,
  });
});

// User registration
app.post('/api/v1/users/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password required' });
    }

    if (users.find(u => u.email === email)) {
      return res.status(409).json({ success: false, error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: (nextId++).toString(),
      email,
      password: hashedPassword,
      firstName,
      lastName,
      role: 'user',
      createdAt: new Date()
    };

    users.push(user);

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...userResponse } = user;
    res.status(201).json({
      success: true,
      data: { user: userResponse, token },
      message: 'User registered successfully'
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ success: false, error: 'Registration failed' });
  }
});

// User login
app.post('/api/v1/users/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password required' });
    }

    const user = users.find(u => u.email === email);
    if (!user || !await bcrypt.compare(password, user.password)) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password: _, ...userResponse } = user;
    res.json({
      success: true,
      data: { user: userResponse, token },
      message: 'Login successful'
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, error: 'Login failed' });
  }
});

// Create avatar
app.post('/api/v1/avatars', authMiddleware, (req, res) => {
  try {
    const { measurements, privacy, metadata } = req.body;
    
    // Deactivate existing avatars
    avatars.forEach(a => {
      if (a.userId === req.user.id) a.isActive = false;
    });

    const avatar = {
      id: (nextId++).toString(),
      userId: req.user.id,
      measurements: {
        ...measurements,
        timestamp: new Date(),
        scanId: measurements.scanId || `scan_${Date.now()}`
      },
      privacy: privacy || { shareData: false, analytics: true },
      metadata: metadata || { scanMethod: 'manual' },
      isActive: true,
      createdAt: new Date()
    };

    avatars.push(avatar);
    res.status(201).json({
      success: true,
      data: avatar,
      message: 'Avatar created successfully'
    });
  } catch (error) {
    console.error('Avatar creation error:', error);
    res.status(500).json({ success: false, error: 'Avatar creation failed' });
  }
});

// Get active avatar
app.get('/api/v1/avatars/active', authMiddleware, (req, res) => {
  const avatar = avatars.find(a => a.userId === req.user.id && a.isActive);
  if (!avatar) {
    return res.status(404).json({ success: false, error: 'No active avatar found' });
  }
  res.json({ success: true, data: avatar });
});

// Get all avatars
app.get('/api/v1/avatars', authMiddleware, (req, res) => {
  const userAvatars = avatars.filter(a => a.userId === req.user.id);
  res.json({
    success: true,
    data: {
      avatars: userAvatars,
      pagination: { page: 1, limit: 10, total: userAvatars.length, pages: 1 }
    }
  });
});

// Get measurements
app.get('/api/v1/measurements', authMiddleware, (req, res) => {
  const avatar = avatars.find(a => a.userId === req.user.id && a.isActive);
  if (!avatar) {
    return res.status(404).json({ success: false, error: 'No active avatar found' });
  }
  res.json({ success: true, data: avatar.measurements });
});

// Update measurements
app.put('/api/v1/measurements', authMiddleware, (req, res) => {
  const avatar = avatars.find(a => a.userId === req.user.id && a.isActive);
  if (!avatar) {
    return res.status(404).json({ success: false, error: 'No active avatar found' });
  }

  Object.assign(avatar.measurements, req.body, { timestamp: new Date() });
  res.json({
    success: true,
    data: avatar.measurements,
    message: 'Measurements updated successfully'
  });
});

// Get clothing
app.get('/api/v1/clothing', (req, res) => {
  res.json({
    success: true,
    data: {
      items: mockClothing,
      pagination: { page: 1, limit: 10, total: mockClothing.length, pages: 1 }
    }
  });
});

app.get('/api/v1/clothing/:id', (req, res) => {
  const item = mockClothing.find(c => c.id === req.params.id);
  if (!item) {
    return res.status(404).json({ success: false, error: 'Clothing item not found' });
  }
  res.json({ success: true, data: item });
});

// Analyze fit
app.post('/api/v1/fitting/analyze', authMiddleware, (req, res) => {
  try {
    const { clothingItemId } = req.body;
    const avatar = avatars.find(a => a.userId === req.user.id && a.isActive);
    
    if (!avatar) {
      return res.status(404).json({ success: false, error: 'Avatar not found' });
    }

    const clothingItem = mockClothing.find(c => c.id === clothingItemId);
    if (!clothingItem) {
      return res.status(404).json({ success: false, error: 'Clothing item not found' });
    }

    // Simple fit analysis
    const measurements = avatar.measurements;
    let bestSize = clothingItem.sizes[0];
    let smallestDifference = Infinity;

    for (const size of clothingItem.sizes) {
      let difference = 0;
      
      if (clothingItem.category === 'shirt' && size.measurements.chest) {
        difference = Math.abs(size.measurements.chest - measurements.chest);
      } else if (clothingItem.category === 'pants' && size.measurements.waist) {
        difference = Math.abs(size.measurements.waist - measurements.waist);
      } else if (clothingItem.category === 'dress' && size.measurements.chest && size.measurements.waist) {
        difference = Math.abs(size.measurements.chest - measurements.chest) + 
                    Math.abs(size.measurements.waist - measurements.waist);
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
      avatarId: avatar.id,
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
    console.error('Fit analysis error:', error);
    res.status(500).json({ success: false, error: 'Fit analysis failed' });
  }
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    available_endpoints: [
      'GET /health',
      'POST /api/v1/users/register',
      'POST /api/v1/users/login',
      'GET /api/v1/avatars',
      'POST /api/v1/avatars',
      'GET /api/v1/measurements',
      'PUT /api/v1/measurements',
      'GET /api/v1/clothing',
      'POST /api/v1/fitting/analyze'
    ]
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

app.listen(PORT, async () => {
  console.log(`🚀 Virtual Fitting Room API server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`💾 Database: In-memory (development mode)`);
  console.log(`🔒 CORS enabled for: localhost:3000, localhost:3003, localhost:3004, localhost:5173`);
  console.log(`🌍 Environment: development`);
  
  // Create a test user for development
  setTimeout(async () => {
    try {
      const testUser = {
        id: (nextId++).toString(),
        email: 'test@example.com',
        password: await bcrypt.hash('password123', 10),
        firstName: 'Test',
        lastName: 'User',
        role: 'user',
        createdAt: new Date()
      };
      users.push(testUser);
      console.log(`👤 Test user created: test@example.com / password123`);
    } catch (error) {
      console.error('Error creating test user:', error);
    }
  }, 100);
});

module.exports = app;