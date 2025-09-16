import express from 'express';
import Joi from 'joi';
import { Avatar } from '../models/Avatar';
import { validateRequest } from '../middleware/validation';
import { AuthRequest } from '../middleware/auth';

const router = express.Router();

const measurementUpdateSchema = Joi.object({
  height: Joi.number().min(100).max(250).optional(),
  chest: Joi.number().min(50).max(200).optional(),
  waist: Joi.number().min(40).max(180).optional(),
  hips: Joi.number().min(50).max(200).optional(),
  shoulderWidth: Joi.number().min(20).max(80).optional(),
  armLength: Joi.number().min(40).max(120).optional(),
  legLength: Joi.number().min(50).max(150).optional(),
});

router.get('/', async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const activeAvatar = await Avatar.findOne({ userId, isActive: true }).select('measurements');

    if (!activeAvatar) {
      return res.status(404).json({
        success: false,
        error: 'No active avatar found'
      });
    }

    res.json({
      success: true,
      data: activeAvatar.measurements
    });
  } catch (error) {
    console.error('Error fetching measurements:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch measurements'
    });
  }
});

router.put('/', validateRequest(measurementUpdateSchema), async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const updates = req.body;

    const activeAvatar = await Avatar.findOne({ userId, isActive: true });

    if (!activeAvatar) {
      return res.status(404).json({
        success: false,
        error: 'No active avatar found'
      });
    }

    // Update measurements
    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        (activeAvatar.measurements as any)[key] = updates[key];
      }
    });

    activeAvatar.measurements.timestamp = new Date();
    await activeAvatar.save();

    res.json({
      success: true,
      data: activeAvatar.measurements,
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

router.get('/history', async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);
    const skip = (page - 1) * limit;

    const [avatars, total] = await Promise.all([
      Avatar.find({ userId })
        .select('measurements createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Avatar.countDocuments({ userId })
    ]);

    res.json({
      success: true,
      data: {
        measurements: avatars.map(avatar => ({
          id: avatar._id,
          measurements: avatar.measurements,
          createdAt: avatar.createdAt
        })),
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching measurement history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch measurement history'
    });
  }
});

export default router;