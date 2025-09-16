import express from 'express';
import Joi from 'joi';
import { Avatar } from '../models/Avatar';
import { validateRequest } from '../middleware/validation';
import { AuthRequest } from '../middleware/auth';

const router = express.Router();

const analyzeSchema = Joi.object({
  clothingItemId: Joi.string().required(),
  avatarId: Joi.string().optional(), // Will use active avatar if not provided
  preferredSize: Joi.string().optional(),
});

// Mock clothing data (should match clothing route)
const mockClothingItems = [
  {
    id: 'shirt-001',
    name: 'Classic Cotton T-Shirt',
    category: 'shirt',
    sizes: [
      { size: 'S', measurements: { chest: 86, waist: 74, length: 66 }, fit: 'regular' },
      { size: 'M', measurements: { chest: 91, waist: 79, length: 69 }, fit: 'regular' },
      { size: 'L', measurements: { chest: 96, waist: 84, length: 72 }, fit: 'regular' },
      { size: 'XL', measurements: { chest: 101, waist: 89, length: 75 }, fit: 'regular' }
    ]
  },
  {
    id: 'jeans-001', 
    name: 'Slim Fit Denim Jeans',
    category: 'pants',
    sizes: [
      { size: '30', measurements: { waist: 76, hips: 94, length: 107 }, fit: 'tight' },
      { size: '32', measurements: { waist: 81, hips: 99, length: 107 }, fit: 'tight' },
      { size: '34', measurements: { waist: 86, hips: 104, length: 107 }, fit: 'tight' },
      { size: '36', measurements: { waist: 91, hips: 109, length: 107 }, fit: 'tight' }
    ]
  }
];

router.post('/analyze', validateRequest(analyzeSchema), async (req: AuthRequest, res) => {
  try {
    const { clothingItemId, avatarId, preferredSize } = req.body;
    const userId = req.user!.id;

    // Get user's avatar
    const avatar = avatarId 
      ? await Avatar.findOne({ _id: avatarId, userId })
      : await Avatar.findOne({ userId, isActive: true });

    if (!avatar) {
      return res.status(404).json({
        success: false,
        error: 'Avatar not found'
      });
    }

    // Get clothing item
    const clothingItem = mockClothingItems.find(item => item.id === clothingItemId);
    if (!clothingItem) {
      return res.status(404).json({
        success: false,
        error: 'Clothing item not found'
      });
    }

    // Perform fit analysis
    const fittingResult = analyzeFit(avatar.measurements, clothingItem, preferredSize);

    res.json({
      success: true,
      data: fittingResult
    });
  } catch (error) {
    console.error('Error analyzing fit:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze fit'
    });
  }
});

function analyzeFit(measurements: any, clothingItem: any, preferredSize?: string) {
  const issues: any[] = [];
  let bestSize = clothingItem.sizes[0];
  let smallestDifference = Infinity;

  // Find best size based on measurements
  for (const size of clothingItem.sizes) {
    let difference = 0;

    if (clothingItem.category === 'shirt') {
      difference = Math.abs(size.measurements.chest - measurements.chest);
    } else if (clothingItem.category === 'pants') {
      difference = Math.abs(size.measurements.waist - measurements.waist) +
                   Math.abs(size.measurements.hips - measurements.hips);
    }

    if (difference < smallestDifference) {
      smallestDifference = difference;
      bestSize = size;
    }
  }

  // Use preferred size if provided
  if (preferredSize) {
    const preferredSizeData = clothingItem.sizes.find((s: any) => s.size === preferredSize);
    if (preferredSizeData) {
      bestSize = preferredSizeData;
    }
  }

  // Analyze fit quality
  let fitQuality: 'excellent' | 'good' | 'fair' | 'poor' = 'good';
  let confidence = 0.8;

  if (clothingItem.category === 'shirt') {
    const chestDiff = Math.abs(bestSize.measurements.chest - measurements.chest);
    
    if (chestDiff < 2) {
      fitQuality = 'excellent';
      confidence = 0.95;
    } else if (chestDiff < 4) {
      fitQuality = 'good';
      confidence = 0.85;
    } else if (chestDiff < 8) {
      fitQuality = 'fair';
      confidence = 0.70;
      issues.push({
        type: chestDiff > 0 ? 'too_loose' : 'too_tight',
        severity: 'moderate',
        bodyPart: 'chest',
        description: `Chest fit may be ${chestDiff > 0 ? 'loose' : 'tight'}`
      });
    } else {
      fitQuality = 'poor';
      confidence = 0.50;
      issues.push({
        type: chestDiff > 0 ? 'too_loose' : 'too_tight',
        severity: 'major',
        bodyPart: 'chest',
        description: `Chest fit will be ${chestDiff > 0 ? 'too loose' : 'too tight'}`
      });
    }
  }

  if (clothingItem.category === 'pants') {
    const waistDiff = Math.abs(bestSize.measurements.waist - measurements.waist);
    const hipDiff = Math.abs(bestSize.measurements.hips - measurements.hips);
    
    if (waistDiff < 2 && hipDiff < 3) {
      fitQuality = 'excellent';
      confidence = 0.95;
    } else if (waistDiff < 4 && hipDiff < 6) {
      fitQuality = 'good';
      confidence = 0.85;
    } else if (waistDiff < 8 && hipDiff < 12) {
      fitQuality = 'fair';
      confidence = 0.70;
      if (waistDiff > 4) {
        issues.push({
          type: waistDiff > 0 ? 'too_loose' : 'too_tight',
          severity: 'moderate',
          bodyPart: 'waist',
          description: `Waist may be ${waistDiff > 0 ? 'loose' : 'tight'}`
        });
      }
    } else {
      fitQuality = 'poor';
      confidence = 0.50;
      issues.push({
        type: 'width_issue',
        severity: 'major',
        bodyPart: 'waist/hips',
        description: 'Significant size mismatch detected'
      });
    }
  }

  return {
    clothingItemId: clothingItem.id,
    avatarId: 'current',
    recommendedSize: bestSize.size,
    fitQuality,
    issues,
    confidence,
    analysis: {
      bestSize: bestSize,
      measurements: measurements,
      sizingNotes: `Based on your measurements, size ${bestSize.size} is recommended.`
    }
  };
}

router.get('/history', async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);

    // Mock fitting history
    const mockHistory = [
      {
        id: '1',
        clothingItemId: 'shirt-001',
        clothingName: 'Classic Cotton T-Shirt',
        recommendedSize: 'M',
        fitQuality: 'excellent',
        confidence: 0.95,
        createdAt: new Date(Date.now() - 86400000) // 1 day ago
      },
      {
        id: '2',
        clothingItemId: 'jeans-001',
        clothingName: 'Slim Fit Denim Jeans',
        recommendedSize: '32',
        fitQuality: 'good',
        confidence: 0.85,
        createdAt: new Date(Date.now() - 172800000) // 2 days ago
      }
    ];

    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedHistory = mockHistory.slice(startIndex, endIndex);

    res.json({
      success: true,
      data: {
        history: paginatedHistory,
        pagination: {
          page,
          limit,
          total: mockHistory.length,
          pages: Math.ceil(mockHistory.length / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching fitting history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch fitting history'
    });
  }
});

export default router;