# Frontend Architecture & Component Documentation

## Overview

The Virtual Fitting Room frontend is built with React 18 and TypeScript, featuring a modern component architecture with 3D visualization powered by Babylon.js. The application provides an immersive virtual try-on experience with real-time avatar rendering and AI-powered fit analysis.

## Technology Stack

### Core Technologies
- **React 18**: Modern UI framework with concurrent features
- **TypeScript**: Type-safe development and better IDE support
- **Vite**: Fast build tool with HMR (Hot Module Replacement)
- **TailwindCSS v4**: Utility-first CSS framework

### 3D & Visualization
- **Babylon.js 6**: WebGL 3D rendering engine
- **Havok Physics**: Physics simulation for realistic cloth behavior
- **WebGL2**: Hardware-accelerated graphics rendering

### State Management
- **Zustand**: Lightweight state management
- **React Query**: Server state management and caching
- **Local Storage**: Persistent client-side storage

### Styling & UI
- **TailwindCSS**: Responsive design system
- **Framer Motion**: Advanced animations and transitions
- **CSS Grid/Flexbox**: Layout systems

## Project Structure

```
web-platform/src/
├── components/           # React components
│   ├── BabylonViewer.tsx    # 3D rendering component
│   ├── FittingRoom.tsx      # Main fitting room interface
│   ├── LoginForm.tsx        # Authentication form
│   └── MeasurementControls.tsx # Body measurement controls
├── stores/              # State management
│   └── avatarStore.ts       # Avatar and measurement state
├── utils/               # Helper functions
│   ├── avatarMeshGenerator.ts  # 3D avatar generation
│   └── clothingSimulator.ts   # Clothing physics simulation
├── types/               # TypeScript definitions
│   └── index.ts             # Type definitions
├── api/                 # API client
│   └── client.ts            # HTTP client and API calls
├── assets/              # Static assets
│   ├── textures/            # Clothing textures
│   └── meshes/              # 3D models
├── styles/              # Global styles
│   └── index.css            # TailwindCSS and custom styles
├── App.tsx              # Root component
└── main.tsx             # Application entry point
```

## Component Architecture

### Component Hierarchy

```
App
├── LoginForm
└── FittingRoom
    ├── Header (Hero Section)
    ├── MainContent
    │   ├── BabylonViewer (3D Scene)
    │   │   ├── Scene
    │   │   ├── Camera
    │   │   ├── Lighting
    │   │   ├── AvatarMesh
    │   │   ├── ClothingMesh
    │   │   └── PhysicsWorld
    │   └── Sidebar
    │       ├── ClothingSelector
    │       ├── FitAnalysisPanel
    │       └── MeasurementControls
    └── Footer
```

## Core Components

### 1. App Component

**File**: `src/App.tsx`

**Purpose**: Root application component handling authentication state and routing.

**Props**: None

**State**:
```typescript
interface AppState {
  isAuthenticated: boolean;
  user: User | null;
  loading: boolean;
}
```

**Key Features**:
- Authentication guard
- Global error boundary
- Theme provider
- Route management

**Example Usage**:
```tsx
function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  
  useEffect(() => {
    // Check for existing token
    const token = localStorage.getItem('vfr_token');
    if (token) {
      validateToken(token).then(setIsAuthenticated);
    }
  }, []);
  
  return (
    <div className="min-h-screen bg-gray-50">
      {isAuthenticated ? (
        <FittingRoom />
      ) : (
        <LoginForm onLogin={setIsAuthenticated} />
      )}
    </div>
  );
}
```

### 2. LoginForm Component

**File**: `src/components/LoginForm.tsx`

**Purpose**: User authentication interface with form validation.

**Props**:
```typescript
interface LoginFormProps {
  onLogin: (success: boolean) => void;
}
```

**Features**:
- Form validation with real-time feedback
- Password visibility toggle
- Loading states and error handling
- Responsive design

**State Management**:
```typescript
interface LoginState {
  email: string;
  password: string;
  loading: boolean;
  errors: {
    email?: string;
    password?: string;
    general?: string;
  };
}
```

**Validation Rules**:
- Email: Valid email format required
- Password: Minimum 8 characters
- Rate limiting: Prevent rapid submission

**Example Usage**:
```tsx
<LoginForm 
  onLogin={(success) => {
    if (success) {
      setIsAuthenticated(true);
    }
  }}
/>
```

### 3. FittingRoom Component

**File**: `src/components/FittingRoom.tsx`

**Purpose**: Main virtual fitting room interface with 3D visualization and controls.

**Props**:
```typescript
interface FittingRoomProps {
  clothingItems?: ClothingItem[];
  onFittingComplete?: (result: FittingResult) => void;
}
```

**State Management**:
```typescript
interface FittingRoomState {
  selectedClothing: ClothingItem | undefined;
  fittingResult: FittingResult | null;
  showControls: boolean;
  isFullscreen: boolean;
}
```

**Key Features**:
- Premium hero section with gradient backgrounds
- 3D viewer integration
- Clothing selection cards
- AI fit analysis display
- Fullscreen mode support

**Layout Structure**:
```tsx
<div className="min-h-screen">
  {/* Hero Section */}
  <div className="bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
    <h1>Virtual Fitting Room</h1>
    <div className="accuracy-badges">
      <span>🎯 95% Accuracy</span>
      <span>📱 LiDAR Powered</span>
    </div>
  </div>
  
  {/* Main Content */}
  <div className="grid lg:grid-cols-3 gap-8">
    {/* 3D Viewer */}
    <div className="lg:col-span-2">
      <BabylonViewer />
    </div>
    
    {/* Sidebar */}
    <div className="space-y-6">
      <ClothingSelector />
      <FitAnalysisPanel />
      <MeasurementControls />
    </div>
  </div>
</div>
```

### 4. BabylonViewer Component

**File**: `src/components/BabylonViewer.tsx`

**Purpose**: 3D scene rendering and avatar visualization using Babylon.js.

**Props**:
```typescript
interface BabylonViewerProps {
  clothingItem?: ClothingItem;
  onFittingComplete?: (result: FittingResult) => void;
  className?: string;
}
```

**3D Scene Setup**:
```typescript
class SceneManager {
  private scene: Scene;
  private engine: Engine;
  private camera: FreeCamera;
  
  async initializeScene(canvas: HTMLCanvasElement) {
    // Create engine and scene
    this.engine = new Engine(canvas, true);
    this.scene = new Scene(this.engine);
    
    // Setup camera
    this.camera = new FreeCamera("camera", new Vector3(0, 5, -10), this.scene);
    this.camera.setTarget(Vector3.Zero());
    
    // Setup lighting
    const light = new HemisphericLight("light", new Vector3(0, 1, 0), this.scene);
    light.intensity = 0.7;
    
    // Enable physics
    await this.setupPhysics();
    
    // Load avatar and clothing
    await this.loadAvatar();
  }
  
  async setupPhysics() {
    const havokInstance = await HavokPhysics();
    this.scene.enablePhysics(new Vector3(0, -9.81, 0), new HavokPlugin(true, havokInstance));
  }
}
```

**Avatar Generation**:
```typescript
const generateAvatar = (measurements: BodyMeasurements): Mesh => {
  const avatar = MeshBuilder.CreateCylinder("avatar", {
    height: measurements.height / 100, // Convert cm to meters
    diameterTop: measurements.chest / 100,
    diameterBottom: measurements.waist / 100,
    tessellation: 24
  }, scene);
  
  // Apply materials and textures
  const material = new StandardMaterial("avatarMaterial", scene);
  material.diffuseColor = new Color3(0.8, 0.7, 0.6); // Skin tone
  avatar.material = material;
  
  return avatar;
};
```

**Performance Optimizations**:
- Level of detail (LOD) system
- Frustum culling
- Texture compression
- Instanced rendering
- Lazy loading of 3D assets

### 5. MeasurementControls Component

**File**: `src/components/MeasurementControls.tsx`

**Purpose**: Interactive controls for adjusting body measurements.

**Props**:
```typescript
interface MeasurementControlsProps {
  onMeasurementChange: (measurement: string, value: number) => void;
  className?: string;
}
```

**Measurement Sliders**:
```typescript
const measurementConfig: MeasurementSlider[] = [
  {
    id: 'height',
    label: 'Height',
    min: 140,
    max: 220,
    step: 1,
    unit: 'cm',
    category: 'body'
  },
  {
    id: 'chest',
    label: 'Chest',
    min: 70,
    max: 140,
    step: 0.5,
    unit: 'cm',
    category: 'body'
  }
  // ... more measurements
];
```

**Slider Component**:
```tsx
const MeasurementSlider: React.FC<SliderProps> = ({ 
  measurement, 
  value, 
  onChange 
}) => {
  return (
    <div className="measurement-slider">
      <label className="flex justify-between">
        <span>{measurement.label}</span>
        <span>{value} {measurement.unit}</span>
      </label>
      <input
        type="range"
        min={measurement.min}
        max={measurement.max}
        step={measurement.step}
        value={value}
        onChange={(e) => onChange(measurement.id, Number(e.target.value))}
        className="slider w-full"
      />
    </div>
  );
};
```

## State Management

### Zustand Store Architecture

**File**: `src/stores/avatarStore.ts`

**Purpose**: Centralized state management for avatar data and user preferences.

```typescript
interface AvatarStore {
  // State
  currentAvatar: AvatarData | null;
  measurements: BodyMeasurements | null;
  viewerSettings: ViewerSettings;
  loading: boolean;
  error: string | null;
  
  // Actions
  generateAvatarFromMeasurements: (measurements: BodyMeasurements) => Promise<void>;
  updateMeasurements: (measurements: Partial<BodyMeasurements>) => Promise<void>;
  updateViewerSettings: (settings: Partial<ViewerSettings>) => void;
  clearError: () => void;
}

const useAvatarStore = create<AvatarStore>((set, get) => ({
  // Initial state
  currentAvatar: null,
  measurements: null,
  viewerSettings: {
    showMeasurements: false,
    showWireframe: false,
    enablePhysics: true,
    lightingPreset: 'studio',
    backgroundType: 'environment'
  },
  loading: false,
  error: null,
  
  // Actions
  generateAvatarFromMeasurements: async (measurements) => {
    set({ loading: true, error: null });
    try {
      const avatar = await apiClient.createAvatar({ measurements });
      set({ 
        currentAvatar: avatar, 
        measurements,
        loading: false 
      });
    } catch (error) {
      set({ 
        error: error.message, 
        loading: false 
      });
    }
  },
  
  updateMeasurements: async (newMeasurements) => {
    const { measurements } = get();
    if (!measurements) return;
    
    const updated = { ...measurements, ...newMeasurements };
    set({ measurements: updated });
    
    try {
      await apiClient.updateMeasurements(updated);
      get().generateAvatarFromMeasurements(updated);
    } catch (error) {
      set({ error: error.message });
    }
  },
  
  updateViewerSettings: (settings) => {
    set(state => ({
      viewerSettings: { ...state.viewerSettings, ...settings }
    }));
  },
  
  clearError: () => set({ error: null })
}));
```

### Store Usage Patterns

**Component Integration**:
```tsx
const FittingRoom: React.FC = () => {
  const {
    currentAvatar,
    measurements,
    generateAvatarFromMeasurements,
    updateMeasurements,
    loading,
    error
  } = useAvatarStore();
  
  const handleMeasurementChange = (measurement: string, value: number) => {
    updateMeasurements({ [measurement]: value });
  };
  
  if (!measurements) {
    return <CreateAvatarPrompt />;
  }
  
  return (
    <div>
      {error && <ErrorMessage message={error} />}
      {loading && <LoadingSpinner />}
      <BabylonViewer avatar={currentAvatar} />
      <MeasurementControls onMeasurementChange={handleMeasurementChange} />
    </div>
  );
};
```

## 3D Rendering Pipeline

### Babylon.js Integration

**Scene Setup Process**:
1. **Engine Initialization**: Create WebGL context
2. **Scene Creation**: Setup 3D world
3. **Camera Configuration**: Position and controls
4. **Lighting Setup**: Realistic illumination
5. **Physics Enabling**: Havok physics engine
6. **Asset Loading**: Meshes and textures
7. **Animation System**: Smooth transitions

**Avatar Generation Pipeline**:
```typescript
class AvatarGenerator {
  async generateFromMeasurements(measurements: BodyMeasurements): Promise<Mesh> {
    // 1. Create base mesh
    const baseMesh = await this.createBaseMesh(measurements);
    
    // 2. Apply proportional scaling
    const scaledMesh = this.applyProportions(baseMesh, measurements);
    
    // 3. Add anatomical details
    const detailedMesh = this.addAnatomicalFeatures(scaledMesh);
    
    // 4. Apply materials and textures
    const texturedMesh = this.applyMaterials(detailedMesh);
    
    // 5. Setup physics colliders
    const physicsMesh = this.addPhysicsColliders(texturedMesh);
    
    return physicsMesh;
  }
  
  private createBaseMesh(measurements: BodyMeasurements): Mesh {
    // Generate procedural body mesh
    const torso = MeshBuilder.CreateCylinder("torso", {
      height: measurements.height * 0.4 / 100,
      diameterTop: measurements.chest / 100,
      diameterBottom: measurements.waist / 100
    });
    
    const hips = MeshBuilder.CreateCylinder("hips", {
      height: measurements.height * 0.2 / 100,
      diameter: measurements.hips / 100
    });
    
    return Mesh.MergeMeshes([torso, hips]);
  }
}
```

**Clothing Simulation**:
```typescript
class ClothingSimulator {
  async applyClothing(avatar: Mesh, clothing: ClothingItem): Promise<Mesh> {
    // 1. Load clothing mesh
    const clothingMesh = await this.loadClothingMesh(clothing.meshUrl);
    
    // 2. Scale to fit avatar
    const fittedMesh = this.fitToAvatar(clothingMesh, avatar);
    
    // 3. Apply material properties
    const materializedMesh = this.applyClothingMaterial(fittedMesh, clothing.material);
    
    // 4. Setup physics behavior
    const physicsMesh = this.setupClothPhysics(materializedMesh);
    
    // 5. Attach to avatar
    const attachedMesh = this.attachToAvatar(physicsMesh, avatar);
    
    return attachedMesh;
  }
  
  private setupClothPhysics(mesh: Mesh): Mesh {
    // Create soft body physics
    const softBody = new SoftBody(mesh, {
      mass: 0.1,
      elasticity: 0.8,
      damping: 0.9
    });
    
    // Add constraints
    softBody.addConstraints();
    
    return mesh;
  }
}
```

## Styling System

### TailwindCSS Configuration

**File**: `tailwind.config.js`

```javascript
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        }
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        }
      }
    },
  },
  plugins: [],
}
```

### Custom CSS Classes

**File**: `src/index.css`

```css
/* TailwindCSS Import */
@import "tailwindcss";

/* Custom Slider Styles */
.slider {
  -webkit-appearance: none;
  appearance: none;
  height: 6px;
  border-radius: 3px;
  background: #e5e7eb;
  outline: none;
}

.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #3b82f6;
  cursor: pointer;
  border: 2px solid white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

/* 3D Viewer Container */
.vfr-viewer-container {
  position: relative;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  border-radius: 8px;
  overflow: hidden;
}

/* Loading Animation */
.loading-spinner {
  border: 3px solid #f3f3f3;
  border-top: 3px solid #3b82f6;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Button Hover Effects */
.btn-hover {
  transition: all 0.2s ease-in-out;
}

.btn-hover:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

/* Card Hover Effects */
.card-hover {
  transition: all 0.3s ease-in-out;
}

.card-hover:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
}
```

## Performance Optimization

### Component Optimization

**React.memo for Pure Components**:
```tsx
const MeasurementSlider = React.memo<SliderProps>(({ 
  measurement, 
  value, 
  onChange 
}) => {
  return (
    <div className="measurement-slider">
      {/* Component content */}
    </div>
  );
});
```

**useMemo for Expensive Calculations**:
```tsx
const FittingRoom: React.FC = () => {
  const { measurements } = useAvatarStore();
  
  const avatarMeshData = useMemo(() => {
    if (!measurements) return null;
    return generateAvatarMesh(measurements);
  }, [measurements]);
  
  return <BabylonViewer meshData={avatarMeshData} />;
};
```

**useCallback for Stable References**:
```tsx
const FittingRoom: React.FC = () => {
  const { updateMeasurements } = useAvatarStore();
  
  const handleMeasurementChange = useCallback((measurement: string, value: number) => {
    updateMeasurements({ [measurement]: value });
  }, [updateMeasurements]);
  
  return <MeasurementControls onMeasurementChange={handleMeasurementChange} />;
};
```

### 3D Performance Optimization

**Level of Detail (LOD)**:
```typescript
class LODManager {
  setupLOD(mesh: Mesh) {
    const lod = new LODGroup("avatarLOD");
    
    // High detail (close up)
    lod.addLODLevel(0, mesh);
    
    // Medium detail (normal view)
    const mediumMesh = mesh.createInstance("avatarMedium");
    mediumMesh.material = simplifiedMaterial;
    lod.addLODLevel(50, mediumMesh);
    
    // Low detail (far away)
    const lowMesh = createSimplifiedMesh(mesh);
    lod.addLODLevel(100, lowMesh);
    
    return lod;
  }
}
```

**Texture Optimization**:
```typescript
const optimizeTextures = (textures: Texture[]) => {
  textures.forEach(texture => {
    // Enable compression
    texture.format = Engine.TEXTUREFORMAT_RGB;
    
    // Generate mipmaps
    texture.generateMipMaps = true;
    
    // Set appropriate filtering
    texture.wrapU = Texture.CLAMP_ADDRESSMODE;
    texture.wrapV = Texture.CLAMP_ADDRESSMODE;
  });
};
```

## Testing Strategy

### Unit Testing

**Component Testing with React Testing Library**:
```typescript
// MeasurementControls.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { MeasurementControls } from './MeasurementControls';

describe('MeasurementControls', () => {
  it('calls onMeasurementChange when slider value changes', () => {
    const mockOnChange = jest.fn();
    
    render(<MeasurementControls onMeasurementChange={mockOnChange} />);
    
    const heightSlider = screen.getByLabelText(/height/i);
    fireEvent.change(heightSlider, { target: { value: '180' } });
    
    expect(mockOnChange).toHaveBeenCalledWith('height', 180);
  });
});
```

**Store Testing**:
```typescript
// avatarStore.test.ts
import { renderHook, act } from '@testing-library/react-hooks';
import { useAvatarStore } from './avatarStore';

describe('AvatarStore', () => {
  it('updates measurements correctly', async () => {
    const { result } = renderHook(() => useAvatarStore());
    
    await act(async () => {
      await result.current.updateMeasurements({ height: 180 });
    });
    
    expect(result.current.measurements?.height).toBe(180);
  });
});
```

### Integration Testing

**3D Rendering Tests**:
```typescript
// BabylonViewer.test.tsx
import { render } from '@testing-library/react';
import { BabylonViewer } from './BabylonViewer';

// Mock Babylon.js
jest.mock('@babylonjs/core', () => ({
  Engine: jest.fn(),
  Scene: jest.fn(),
  FreeCamera: jest.fn(),
}));

describe('BabylonViewer', () => {
  it('initializes 3D scene correctly', () => {
    const { container } = render(<BabylonViewer />);
    const canvas = container.querySelector('canvas');
    expect(canvas).toBeInTheDocument();
  });
});
```

## Error Handling

### Error Boundaries

```tsx
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    // Log to external service
    logErrorToService(error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-fallback">
          <h2>Something went wrong</h2>
          <p>We're sorry, but something unexpected happened.</p>
          <button onClick={() => window.location.reload()}>
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
```

### Async Error Handling

```tsx
const useSafeAsync = <T,>(asyncFn: () => Promise<T>) => {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(false);
  
  const execute = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await asyncFn();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'));
    } finally {
      setLoading(false);
    }
  }, [asyncFn]);
  
  return { data, error, loading, execute };
};
```

## Accessibility

### ARIA Labels and Semantic HTML

```tsx
const MeasurementSlider: React.FC<SliderProps> = ({ measurement, value, onChange }) => {
  const sliderId = `slider-${measurement.id}`;
  
  return (
    <div className="measurement-slider">
      <label htmlFor={sliderId} className="flex justify-between">
        <span>{measurement.label}</span>
        <span aria-live="polite">{value} {measurement.unit}</span>
      </label>
      <input
        id={sliderId}
        type="range"
        min={measurement.min}
        max={measurement.max}
        step={measurement.step}
        value={value}
        onChange={(e) => onChange(measurement.id, Number(e.target.value))}
        className="slider w-full"
        aria-label={`Adjust ${measurement.label}`}
        aria-valuemin={measurement.min}
        aria-valuemax={measurement.max}
        aria-valuenow={value}
        aria-valuetext={`${value} ${measurement.unit}`}
      />
    </div>
  );
};
```

### Keyboard Navigation

```tsx
const FittingRoom: React.FC = () => {
  const handleKeyDown = (event: KeyboardEvent) => {
    switch (event.key) {
      case 'f':
        if (event.ctrlKey) {
          event.preventDefault();
          toggleFullscreen();
        }
        break;
      case 'Escape':
        if (isFullscreen) {
          exitFullscreen();
        }
        break;
    }
  };
  
  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);
  
  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="fitting-room focus:outline-none"
    >
      {/* Component content */}
    </div>
  );
};
```

## Build & Deployment

### Vite Configuration

**File**: `vite.config.ts`

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@components': resolve(__dirname, 'src/components'),
      '@stores': resolve(__dirname, 'src/stores'),
      '@utils': resolve(__dirname, 'src/utils'),
    },
  },
  build: {
    target: 'esnext',
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          babylon: ['@babylonjs/core', '@babylonjs/gui'],
          ui: ['@headlessui/react', 'framer-motion'],
        },
      },
    },
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:3002',
        changeOrigin: true,
      },
    },
  },
});
```

### Production Optimizations

**Code Splitting**:
```tsx
const LazyBabylonViewer = React.lazy(() => import('./BabylonViewer'));

const FittingRoom: React.FC = () => {
  return (
    <div>
      <Suspense fallback={<LoadingSpinner />}>
        <LazyBabylonViewer />
      </Suspense>
    </div>
  );
};
```

**Bundle Analysis**:
```bash
# Analyze bundle size
npm run build
npx vite-bundle-analyzer dist

# Performance audit
npm run build
npx lighthouse http://localhost:3000 --view
```

---

This documentation provides a comprehensive guide to the frontend architecture, components, and development patterns used in the Virtual Fitting Room platform. For more information, see the [API Documentation](API.md) and [Development Guide](DEVELOPMENT.md).