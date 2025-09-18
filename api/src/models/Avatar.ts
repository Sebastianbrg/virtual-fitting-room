import mongoose, { Document, Schema } from 'mongoose';

export interface BodyMeasurements {
  height: number;
  chest: number;
  waist: number;
  hips: number;
  shoulderWidth: number;
  armLength: number;
  legLength: number;
  timestamp: Date;
  scanId: string;
}

export interface IAvatarDocument extends Document {
  userId: mongoose.Types.ObjectId;
  measurements: BodyMeasurements;
  meshData?: Buffer;
  textureUrl?: string;
  isActive: boolean;
  privacy: {
    shareData: boolean;
    analytics: boolean;
  };
  metadata: {
    scanMethod: 'camera' | 'manual' | 'photo';
    deviceInfo?: string;
    accuracy?: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const BodyMeasurementsSchema = new Schema({
  height: { type: Number, required: true, min: 100, max: 250 },
  chest: { type: Number, required: true, min: 50, max: 200 },
  waist: { type: Number, required: true, min: 40, max: 180 },
  hips: { type: Number, required: true, min: 50, max: 200 },
  shoulderWidth: { type: Number, required: true, min: 20, max: 80 },
  armLength: { type: Number, required: true, min: 40, max: 120 },
  legLength: { type: Number, required: true, min: 50, max: 150 },
  timestamp: { type: Date, default: Date.now },
  scanId: { type: String, required: true, unique: true },
});

const AvatarSchema = new Schema({
  userId: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true 
  },
  measurements: { 
    type: BodyMeasurementsSchema, 
    required: true 
  },
  meshData: { 
    type: Buffer,
    select: false 
  },
  textureUrl: { 
    type: String,
    validate: {
      validator: function(v: string) {
        return !v || /^https?:\/\/.+/.test(v);
      },
      message: 'Texture URL must be a valid HTTP(S) URL'
    }
  },
  isActive: { 
    type: Boolean, 
    default: true 
  },
  privacy: {
    shareData: { type: Boolean, default: false },
    analytics: { type: Boolean, default: true },
  },
  metadata: {
    scanMethod: { 
      type: String, 
      enum: ['camera', 'manual', 'photo'], 
      required: true 
    },
    deviceInfo: { type: String },
    accuracy: { type: Number, min: 0, max: 1 },
  },
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      delete ret.meshData;
      delete ret.__v;
      return ret;
    }
  }
});

AvatarSchema.index({ userId: 1, isActive: 1 });
AvatarSchema.index({ 'measurements.scanId': 1 }, { unique: true });
AvatarSchema.index({ createdAt: -1 });

AvatarSchema.pre('save', function(next) {
  if (this.isActive) {
    Avatar.updateMany(
      { userId: this.userId, _id: { $ne: this._id } },
      { isActive: false }
    ).exec();
  }
  next();
});

AvatarSchema.methods.toSafeJSON = function() {
  const obj = this.toObject();
  delete obj.meshData;
  return obj;
};

AvatarSchema.statics.findActiveByUserId = function(userId: mongoose.Types.ObjectId) {
  return this.findOne({ userId, isActive: true });
};

AvatarSchema.statics.findByUserIdWithHistory = function(userId: mongoose.Types.ObjectId, limit = 10) {
  return this.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('-meshData');
};

export const Avatar = mongoose.model<IAvatarDocument>('Avatar', AvatarSchema);