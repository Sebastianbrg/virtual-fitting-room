import express from 'express';
import Joi from 'joi';
import { Avatar, BodyMeasurements } from '../models/Avatar';
import { validateRequest } from '../middleware/validation';
import { AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { EncryptionService } from '../services/encryptionService';
import { AvatarGeneratorService } from '../services/avatarGeneratorService';

const router = express.Router();
const encryptionService = new EncryptionService();
const avatarGenerator = new AvatarGeneratorService();

const measurementSchema = Joi.object({
  height: Joi.number().min(100).max(250).required(),
  chest: Joi.number().min(50).max(200).required(),
  waist: Joi.number().min(40).max(180).required(),
  hips: Joi.number().min(50).max(200).required(),
  shoulderWidth: Joi.number().min(20).max(80).required(),
  armLength: Joi.number().min(40).max(120).required(),
  legLength: Joi.number().min(50).max(150).required(),
  scanId: Joi.string().uuid().required(),
});

const createAvatarSchema = Joi.object({
  measurements: measurementSchema.required(),
  privacy: Joi.object({
    shareData: Joi.boolean().default(false),
    analytics: Joi.boolean().default(true),
  }).default({}),
  metadata: Joi.object({
    scanMethod: Joi.string().valid('camera', 'manual', 'photo').required(),
    deviceInfo: Joi.string().optional(),
    accuracy: Joi.number().min(0).max(1).optional(),
  }).required(),
});

const updateAvatarSchema = Joi.object({
  measurements: measurementSchema.optional(),
  privacy: Joi.object({
    shareData: Joi.boolean(),
    analytics: Joi.boolean(),
  }).optional(),
  isActive: Joi.boolean().optional(),
});

router.post('/', validateRequest(createAvatarSchema), async (req: AuthRequest, res) => {
  try {
    const { measurements, privacy, metadata } = req.body;
    const userId = req.user!.id;

    const existingAvatar = await Avatar.findOne({ 
      'measurements.scanId': measurements.scanId 
    });
    
    if (existingAvatar) {
      return res.status(409).json({
        success: false,
        error: 'Avatar with this scan ID already exists'
      });
    }

    const measurementsWithTimestamp: BodyMeasurements = {
      ...measurements,
      timestamp: new Date(),
    };

    const meshData = await avatarGenerator.generateMesh(measurementsWithTimestamp);
    const encryptedMeshData = encryptionService.encrypt(meshData);

    const avatar = new Avatar({
      userId,
      measurements: measurementsWithTimestamp,
      meshData: encryptedMeshData,
      privacy: privacy || {},
      metadata,
      isActive: true,
    });

    await avatar.save();

    res.status(201).json({
      success: true,
      data: avatar.toSafeJSON(),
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

router.get('/', async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);
    const skip = (page - 1) * limit;

    const [avatars, total] = await Promise.all([
      Avatar.find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-meshData'),
      Avatar.countDocuments({ userId })
    ]);

    res.json({
      success: true,
      data: {
        avatars,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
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

router.get('/active', async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const avatar = await Avatar.findActiveByUserId(userId);

    if (!avatar) {
      return res.status(404).json({
        success: false,
        error: 'No active avatar found'
      });
    }

    res.json({
      success: true,
      data: avatar.toSafeJSON()
    });
  } catch (error) {
    console.error('Error fetching active avatar:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch active avatar'
    });
  }
});

router.get('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const avatar = await Avatar.findOne({ _id: id, userId }).select('-meshData');

    if (!avatar) {
      return res.status(404).json({
        success: false,
        error: 'Avatar not found'
      });
    }

    res.json({
      success: true,
      data: avatar
    });
  } catch (error) {
    console.error('Error fetching avatar:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch avatar'
    });
  }
});

router.get('/:id/mesh', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const avatar = await Avatar.findOne({ _id: id, userId }).select('+meshData');

    if (!avatar || !avatar.meshData) {
      return res.status(404).json({
        success: false,
        error: 'Avatar mesh data not found'
      });
    }

    const decryptedMeshData = encryptionService.decrypt(avatar.meshData);

    res.set({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="avatar-${id}.mesh"`,
      'Cache-Control': 'private, max-age=3600',
    });

    res.send(decryptedMeshData);
  } catch (error) {
    console.error('Error fetching avatar mesh:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch avatar mesh'
    });
  }
});

router.put('/:id', validateRequest(updateAvatarSchema), async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const updates = req.body;

    const avatar = await Avatar.findOne({ _id: id, userId });

    if (!avatar) {
      return res.status(404).json({
        success: false,
        error: 'Avatar not found'
      });
    }

    if (updates.measurements) {
      const updatedMeasurements: BodyMeasurements = {
        ...updates.measurements,
        timestamp: new Date(),
      };
      
      const meshData = await avatarGenerator.generateMesh(updatedMeasurements);
      const encryptedMeshData = encryptionService.encrypt(meshData);
      
      avatar.measurements = updatedMeasurements;
      avatar.meshData = encryptedMeshData;
    }

    if (updates.privacy) {
      avatar.privacy = { ...avatar.privacy, ...updates.privacy };
    }

    if (typeof updates.isActive === 'boolean') {
      avatar.isActive = updates.isActive;
    }

    await avatar.save();

    res.json({
      success: true,
      data: avatar.toSafeJSON(),
      message: 'Avatar updated successfully'
    });
  } catch (error) {
    console.error('Error updating avatar:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update avatar'
    });
  }
});

router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const avatar = await Avatar.findOne({ _id: id, userId });

    if (!avatar) {
      return res.status(404).json({
        success: false,
        error: 'Avatar not found'
      });
    }

    await Avatar.deleteOne({ _id: id });

    res.json({
      success: true,
      message: 'Avatar deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting avatar:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete avatar'
    });
  }
});

router.post('/:id/activate', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const avatar = await Avatar.findOne({ _id: id, userId });

    if (!avatar) {
      return res.status(404).json({
        success: false,
        error: 'Avatar not found'
      });
    }

    await Avatar.updateMany({ userId }, { isActive: false });
    avatar.isActive = true;
    await avatar.save();

    res.json({
      success: true,
      data: avatar.toSafeJSON(),
      message: 'Avatar activated successfully'
    });
  } catch (error) {
    console.error('Error activating avatar:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to activate avatar'
    });
  }
});

export default router;