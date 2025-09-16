import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { rateLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';
import { authMiddleware } from './middleware/auth';

// Import routes
import userRoutes from './routes/users';
import avatarRoutes from './routes/avatars';
import measurementRoutes from './routes/measurements';
import clothingRoutes from './routes/clothing';
import fittingRoutes from './routes/fitting';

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

// Database connection
const connectDB = async () => {
  try {
    if (process.env.USE_MEMORY_DB === 'true') {
      console.log('🧠 Using in-memory database for development');
      return;
    }

    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/virtual-fitting-room';
    
    await mongoose.connect(mongoUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    console.log('🍃 Connected to MongoDB');
    
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
    });

  } catch (error) {
    console.error('Failed to connect to database:', error);
    console.log('🧠 Falling back to in-memory database');
    process.env.USE_MEMORY_DB = 'true';
  }
};

connectDB();

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    database: process.env.USE_MEMORY_DB === 'true' ? 'in-memory' : 'mongodb',
    environment: process.env.NODE_ENV || 'development',
  });
});

// API Routes
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/avatars', authMiddleware, avatarRoutes);
app.use('/api/v1/measurements', authMiddleware, measurementRoutes);
app.use('/api/v1/clothing', clothingRoutes);
app.use('/api/v1/fitting', authMiddleware, fittingRoutes);

// Handle 404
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

app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`🚀 Virtual Fitting Room API server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔒 CORS enabled for: ${process.env.ALLOWED_ORIGINS || 'localhost:3000,localhost:5173'}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.log('Process terminated');
    if (mongoose.connection.readyState === 1) {
      mongoose.connection.close();
    }
  });
});

export default app;