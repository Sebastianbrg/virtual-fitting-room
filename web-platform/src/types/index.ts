export interface BodyMeasurements {
  height: number;
  chest: number;
  waist: number;
  hips: number;
  shoulderWidth: number;
  armLength: number;
  legLength: number;
  timestamp: string;
  scanId: string;
}

export interface AvatarData {
  id: string;
  measurements: BodyMeasurements;
  meshData?: ArrayBuffer;
  textureUrl?: string;
  created: string;
  updated: string;
}

export interface ClothingItem {
  id: string;
  name: string;
  brand: string;
  category: 'shirt' | 'pants' | 'dress' | 'jacket' | 'skirt';
  sizes: ClothingSize[];
  meshUrl: string;
  textureUrl: string;
  material: ClothingMaterial;
  price: number;
  description: string;
}

export interface ClothingSize {
  size: string;
  measurements: {
    chest?: number;
    waist?: number;
    hips?: number;
    length?: number;
    sleeves?: number;
  };
  fit: 'tight' | 'regular' | 'loose';
}

export interface ClothingMaterial {
  name: string;
  elasticity: number;
  thickness: number;
  weight: number;
  properties: {
    stretch: boolean;
    waterproof: boolean;
    breathable: boolean;
  };
}

export interface FittingResult {
  clothingItemId: string;
  avatarId: string;
  recommendedSize: string;
  fitQuality: 'excellent' | 'good' | 'fair' | 'poor';
  issues: FittingIssue[];
  confidence: number;
}

export interface FittingIssue {
  type: 'too_tight' | 'too_loose' | 'length_issue' | 'width_issue';
  severity: 'minor' | 'moderate' | 'major';
  bodyPart: string;
  description: string;
}

export interface ViewerSettings {
  showMeasurements: boolean;
  showWireframe: boolean;
  enablePhysics: boolean;
  lightingPreset: 'studio' | 'natural' | 'dramatic';
  backgroundType: 'solid' | 'environment' | 'transparent';
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface UserSession {
  userId: string;
  avatarId?: string;
  preferences: {
    units: 'metric' | 'imperial';
    privacy: {
      shareData: boolean;
      analytics: boolean;
    };
  };
}

export interface SceneConfig {
  avatarPosition: [number, number, number];
  cameraPosition: [number, number, number];
  lightSettings: {
    ambient: number;
    directional: {
      intensity: number;
      position: [number, number, number];
    };
  };
  physicsEnabled: boolean;
}

export interface MeasurementSlider {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  category: 'body' | 'clothing';
}