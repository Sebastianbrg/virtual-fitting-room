import React, { useEffect, useRef, useState } from 'react';
import { Engine, Scene, ArcRotateCamera, HemisphericLight, Vector3, MeshBuilder, StandardMaterial, Color3, DirectionalLight } from '@babylonjs/core';
import '@babylonjs/core/Cameras/Inputs/arcRotateCameraKeyboardMoveInput';
import '@babylonjs/core/Cameras/Inputs/arcRotateCameraMouseWheelInput';
import '@babylonjs/core/Cameras/Inputs/arcRotateCameraPointersInput';
import '@babylonjs/loaders/glTF';
import { useAvatarStore } from '../stores/avatarStore';
import { ImprovedAvatarGenerator, HumanoidAvatarGenerator } from '../utils/improvedAvatarGenerator';
import { ClothingSimulator } from '../utils/clothingSimulator';
import { ClothingItem } from '../types/index';

interface BabylonViewerProps {
  clothingItem?: ClothingItem;
  onFittingComplete?: (result: any) => void;
  className?: string;
}

export const BabylonViewer: React.FC<BabylonViewerProps> = ({
  clothingItem,
  onFittingComplete,
  className = ''
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const sceneRef = useRef<Scene | null>(null);
  const avatarMeshRef = useRef<any>(null);
  const clothingMeshRef = useRef<any>(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const { currentAvatar, measurements, viewerSettings } = useAvatarStore();

  useEffect(() => {
    if (!canvasRef.current) return;

    initializeBabylon();

    return () => {
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (measurements && sceneRef.current) {
      updateAvatarMesh();
    }
  }, [measurements]);

  useEffect(() => {
    if (clothingItem && sceneRef.current && avatarMeshRef.current) {
      loadClothingItem();
    }
  }, [clothingItem]);

  useEffect(() => {
    updateViewerSettings();
  }, [viewerSettings]);

  const initializeBabylon = async () => {
    if (!canvasRef.current) return;

    const engine = new Engine(canvasRef.current, true);
    engineRef.current = engine;

    const scene = new Scene(engine);
    sceneRef.current = scene;

    await setupPhysics(scene);
    setupCamera(scene);
    setupLighting(scene);
    setupEnvironment(scene);

    if (measurements) {
      await updateAvatarMesh();
    }

    // Start render loop with proper error handling
    try {
      engine.runRenderLoop(() => scene.render());
    } catch (error) {
      console.warn('Babylon render loop failed, using manual fallback:', error.message);
      // Fallback: manual render loop
      const manualRender = () => {
        if (scene && !scene.isDisposed && engineRef.current) {
          scene.render();
          requestAnimationFrame(manualRender);
        }
      };
      console.log('Starting manual render loop fallback');
      requestAnimationFrame(manualRender);
    }

    window.addEventListener('resize', () => {
      engine.resize();
    });

    setIsLoading(false);
  };

  const setupPhysics = async (scene: Scene) => {
    // Physics disabled for now to ensure stability
    console.log('Physics engine disabled for demo mode');
  };

  const setupCamera = (scene: Scene) => {
    const camera = new ArcRotateCamera(
      'camera',
      -Math.PI / 2,
      Math.PI / 2.2,
      2.5,
      new Vector3(0, 0.5, 0), // Look at center of human body
      scene
    );

    // Set camera as the active camera
    scene.activeCamera = camera;
    camera.setTarget(new Vector3(0, 0.5, 0)); // Target center of avatar
    camera.lowerRadiusLimit = 1.5;
    camera.upperRadiusLimit = 8;
    camera.wheelPrecision = 50; // Smoother zoom

    // Attach camera controls to canvas properly
    if (canvasRef.current) {
      camera.attachControls(canvasRef.current, true);
    }

    console.log('Camera setup complete - interactive controls enabled');
  };

  const setupLighting = (scene: Scene) => {
    const ambientLight = new HemisphericLight('ambient', new Vector3(0, 1, 0), scene);
    ambientLight.intensity = 0.3;

    const directionalLight = new DirectionalLight('directional', new Vector3(-1, -1, -1), scene);
    directionalLight.intensity = 0.8;
    directionalLight.position = new Vector3(5, 10, 5);

    switch (viewerSettings.lightingPreset) {
      case 'natural':
        ambientLight.intensity = 0.5;
        directionalLight.intensity = 0.6;
        break;
      case 'dramatic':
        ambientLight.intensity = 0.1;
        directionalLight.intensity = 1.2;
        break;
      default: // studio
        ambientLight.intensity = 0.3;
        directionalLight.intensity = 0.8;
    }
  };

  const setupEnvironment = (scene: Scene) => {
    if (viewerSettings.backgroundType === 'solid') {
      scene.clearColor = new Color3(0.9, 0.9, 0.9);
    } else if (viewerSettings.backgroundType === 'transparent') {
      scene.clearColor = new Color3(0, 0, 0);
    }

    const ground = MeshBuilder.CreateGround('ground', { size: 10 }, scene);
    const groundMaterial = new StandardMaterial('groundMaterial', scene);
    groundMaterial.diffuseColor = new Color3(0.8, 0.8, 0.8);
    groundMaterial.alpha = 0.3;
    ground.material = groundMaterial;
    ground.position.y = -1;
  };

  const updateAvatarMesh = async () => {
    if (!measurements || !sceneRef.current) return;

    if (avatarMeshRef.current) {
      avatarMeshRef.current.dispose();
    }

    // Try humanoid avatar first, fallback to improved if it fails
    let avatarMesh;
    try {
      const humanoidGenerator = new HumanoidAvatarGenerator();
      avatarMesh = await humanoidGenerator.generateRealisticAvatar(measurements, sceneRef.current);
    } catch (error) {
      console.log('Falling back to improved avatar generator');
      const avatarGenerator = new ImprovedAvatarGenerator();
      avatarMesh = await avatarGenerator.generateMesh(measurements, sceneRef.current);
    }
    
    avatarMeshRef.current = avatarMesh;

    // Apply better materials if not already applied
    if (!avatarMesh.material || avatarMesh.material.name === 'default') {
      const material = new StandardMaterial('avatarMaterial', sceneRef.current);
      material.diffuseColor = new Color3(0.95, 0.8, 0.7); // Better skin tone
      material.specularColor = new Color3(0.2, 0.2, 0.2);
      material.roughness = 0.8;
      material.wireframe = viewerSettings.showWireframe;

      avatarMesh.material = material;
    }
  };

  const loadClothingItem = async () => {
    if (!clothingItem || !sceneRef.current || !avatarMeshRef.current) return;

    if (clothingMeshRef.current) {
      clothingMeshRef.current.dispose();
    }

    const simulator = new ClothingSimulator();
    let clothingMesh;
    
    try {
      clothingMesh = await simulator.loadClothingMesh(
        clothingItem,
        measurements!,
        sceneRef.current
      );
    } catch (error) {
      console.warn(`3D mesh not available for ${clothingItem.name}, creating fallback geometry`);
      
      // Create simple fallback geometry
      if (clothingItem.category === 'shirt') {
        clothingMesh = MeshBuilder.CreateBox('shirt_fallback', { width: 1.2, height: 1.5, depth: 0.3 }, sceneRef.current);
      } else if (clothingItem.category === 'pants') {
        clothingMesh = MeshBuilder.CreateCylinder('pants_fallback', { height: 2, diameterTop: 0.8, diameterBottom: 0.9 }, sceneRef.current);
      } else {
        clothingMesh = MeshBuilder.CreateBox('clothing_fallback', { width: 1, height: 1.5, depth: 0.3 }, sceneRef.current);
      }
      
      // Apply basic material
      const material = new StandardMaterial(clothingItem.name + '_material', sceneRef.current);
      material.diffuseColor = new Color3(0.7, 0.7, 0.9);
      clothingMesh.material = material;
      clothingMesh.position.y = 0.5;
    }

    if (clothingMesh) {
      clothingMeshRef.current = clothingMesh;
      
      if (viewerSettings.enablePhysics) {
        await simulator.simulateClothFitting(
          clothingMesh,
          avatarMeshRef.current,
          sceneRef.current
        );
      }

      const fittingResult = simulator.analyzeFit(
        clothingMesh,
        avatarMeshRef.current,
        clothingItem,
        measurements!
      );

      onFittingComplete?.(fittingResult);
    }
  };

  const updateViewerSettings = () => {
    if (!sceneRef.current) return;

    if (avatarMeshRef.current && avatarMeshRef.current.material) {
      avatarMeshRef.current.material.wireframe = viewerSettings.showWireframe;
    }

    setupLighting(sceneRef.current);
    setupEnvironment(sceneRef.current);
  };

  const cleanup = () => {
    if (engineRef.current) {
      engineRef.current.stopRenderLoop();
      engineRef.current.dispose();
      engineRef.current = null;
    }
    if (sceneRef.current) {
      sceneRef.current.dispose();
      sceneRef.current = null;
    }
  };

  return (
    <div className={`relative w-full h-full ${className}`}>
      <canvas 
        ref={canvasRef}
        className="w-full h-full outline-none"
        style={{ touchAction: 'none' }}
      />
      
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 bg-opacity-75">
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="text-gray-600">Loading 3D viewer...</p>
          </div>
        </div>
      )}

      {viewerSettings.showMeasurements && measurements && (
        <div className="absolute top-4 left-4 bg-white bg-opacity-90 rounded-lg p-4 shadow-lg">
          <h3 className="text-lg font-semibold mb-2">Body Measurements</h3>
          <div className="space-y-1 text-sm">
            <div>Height: {measurements.height.toFixed(1)} cm</div>
            <div>Chest: {measurements.chest.toFixed(1)} cm</div>
            <div>Waist: {measurements.waist.toFixed(1)} cm</div>
            <div>Hips: {measurements.hips.toFixed(1)} cm</div>
          </div>
        </div>
      )}
    </div>
  );
};