import {
  Scene,
  Mesh,
  Vector3,
  PhysicsImpostor,
  StandardMaterial,
  Color3,
  SceneLoader,
  AbstractMesh,
  VertexData,
  VertexBuffer,
} from '@babylonjs/core';
import { ClothingItem, BodyMeasurements, FittingResult, FittingIssue } from '@types/index';

export class ClothingSimulator {
  private clothPhysicsEnabled = false;

  async loadClothingMesh(
    clothingItem: ClothingItem,
    measurements: BodyMeasurements,
    scene: Scene
  ): Promise<Mesh | null> {
    try {
      const result = await SceneLoader.ImportMeshAsync(
        '',
        clothingItem.meshUrl,
        '',
        scene
      );

      if (result.meshes.length === 0) {
        console.warn('No meshes found in clothing item');
        return null;
      }

      const clothingMesh = result.meshes[0] as Mesh;
      clothingMesh.name = `clothing_${clothingItem.id}`;

      this.scaleClothingToMeasurements(clothingMesh, clothingItem, measurements);
      this.applyClothingMaterial(clothingMesh, clothingItem, scene);

      return clothingMesh;
    } catch (error) {
      console.error('Failed to load clothing mesh:', error);
      return this.generateFallbackClothingMesh(clothingItem, measurements, scene);
    }
  }

  private generateFallbackClothingMesh(
    clothingItem: ClothingItem,
    measurements: BodyMeasurements,
    scene: Scene
  ): Mesh {
    let mesh: Mesh;

    switch (clothingItem.category) {
      case 'shirt':
        mesh = this.generateShirtMesh(measurements, scene);
        break;
      case 'pants':
        mesh = this.generatePantsMesh(measurements, scene);
        break;
      case 'dress':
        mesh = this.generateDressMesh(measurements, scene);
        break;
      default:
        mesh = this.generateGenericClothingMesh(measurements, scene);
    }

    mesh.name = `clothing_${clothingItem.id}`;
    this.applyClothingMaterial(mesh, clothingItem, scene);
    
    return mesh;
  }

  private generateShirtMesh(measurements: BodyMeasurements, scene: Scene): Mesh {
    const chestRadius = (measurements.chest / 100) / (2 * Math.PI) + 0.02;
    const waistRadius = (measurements.waist / 100) / (2 * Math.PI) + 0.02;
    const shirtHeight = (measurements.height / 100) * 0.3;
    const shoulderWidth = (measurements.shoulderWidth / 100) + 0.04;

    const positions: number[] = [];
    const indices: number[] = [];
    const normals: number[] = [];

    const segments = 16;
    const heightSegments = 6;

    for (let heightIndex = 0; heightIndex <= heightSegments; heightIndex++) {
      const t = heightIndex / heightSegments;
      const y = shirtHeight * (1 - t);
      const radius = this.lerp(waistRadius, chestRadius, t) + 0.01;

      for (let segment = 0; segment < segments; segment++) {
        const theta = 2 * Math.PI * segment / segments;
        const x = radius * Math.cos(theta);
        const z = radius * Math.sin(theta);

        positions.push(x, y, z);

        const normal = new Vector3(x, 0, z).normalize();
        normals.push(normal.x, normal.y, normal.z);

        if (heightIndex < heightSegments) {
          const current = heightIndex * segments + segment;
          const next = heightIndex * segments + ((segment + 1) % segments);
          const below = (heightIndex + 1) * segments + segment;
          const belowNext = (heightIndex + 1) * segments + ((segment + 1) % segments);

          indices.push(current, next, below);
          indices.push(next, belowNext, below);
        }
      }
    }

    const vertexData = new VertexData();
    vertexData.positions = positions;
    vertexData.indices = indices;
    vertexData.normals = normals;

    const shirt = new Mesh('shirt', scene);
    vertexData.applyToMesh(shirt);

    return shirt;
  }

  private generatePantsMesh(measurements: BodyMeasurements, scene: Scene): Mesh {
    const waistRadius = (measurements.waist / 100) / (2 * Math.PI) + 0.01;
    const hipRadius = (measurements.hips / 100) / (2 * Math.PI) + 0.01;
    const legLength = (measurements.legLength / 100) || (measurements.height / 100) * 0.45;

    const positions: number[] = [];
    const indices: number[] = [];
    const normals: number[] = [];

    const segments = 12;
    const heightSegments = 8;
    const legRadius = 0.08;

    for (let heightIndex = 0; heightIndex <= heightSegments; heightIndex++) {
      const t = heightIndex / heightSegments;
      const y = -legLength * t;
      
      if (t < 0.3) {
        const radius = this.lerp(waistRadius, hipRadius, t / 0.3);
        
        for (let segment = 0; segment < segments; segment++) {
          const theta = 2 * Math.PI * segment / segments;
          const x = radius * Math.cos(theta);
          const z = radius * Math.sin(theta);

          positions.push(x, y, z);
          
          const normal = new Vector3(x, 0, z).normalize();
          normals.push(normal.x, normal.y, normal.z);
        }
      } else {
        for (const legSide of [-1, 1]) {
          const legX = legSide * hipRadius * 0.3;
          
          for (let segment = 0; segment < segments / 2; segment++) {
            const theta = Math.PI * segment / (segments / 2);
            const offsetX = legRadius * Math.cos(theta);
            const offsetZ = legRadius * Math.sin(theta);

            positions.push(legX + offsetX, y, offsetZ);
            
            const normal = new Vector3(offsetX, 0, offsetZ).normalize();
            normals.push(normal.x, normal.y, normal.z);
          }
        }
      }
    }

    const vertexData = new VertexData();
    vertexData.positions = positions;
    vertexData.indices = indices;
    vertexData.normals = normals;

    const pants = new Mesh('pants', scene);
    vertexData.applyToMesh(pants);

    return pants;
  }

  private generateDressMesh(measurements: BodyMeasurements, scene: Scene): Mesh {
    const chestRadius = (measurements.chest / 100) / (2 * Math.PI) + 0.02;
    const waistRadius = (measurements.waist / 100) / (2 * Math.PI) + 0.02;
    const hipRadius = (measurements.hips / 100) / (2 * Math.PI) + 0.03;
    const dressLength = (measurements.height / 100) * 0.6;

    const positions: number[] = [];
    const indices: number[] = [];
    const normals: number[] = [];

    const segments = 20;
    const heightSegments = 10;

    for (let heightIndex = 0; heightIndex <= heightSegments; heightIndex++) {
      const t = heightIndex / heightSegments;
      const y = dressLength * (1 - t);
      
      let radius: number;
      if (t < 0.3) {
        radius = this.lerp(chestRadius, waistRadius, t / 0.3);
      } else if (t < 0.6) {
        radius = waistRadius;
      } else {
        radius = this.lerp(waistRadius, hipRadius * 1.2, (t - 0.6) / 0.4);
      }

      for (let segment = 0; segment < segments; segment++) {
        const theta = 2 * Math.PI * segment / segments;
        const x = radius * Math.cos(theta);
        const z = radius * Math.sin(theta);

        positions.push(x, y, z);

        const normal = new Vector3(x, 0, z).normalize();
        normals.push(normal.x, normal.y, normal.z);

        if (heightIndex < heightSegments) {
          const current = heightIndex * segments + segment;
          const next = heightIndex * segments + ((segment + 1) % segments);
          const below = (heightIndex + 1) * segments + segment;
          const belowNext = (heightIndex + 1) * segments + ((segment + 1) % segments);

          indices.push(current, next, below);
          indices.push(next, belowNext, below);
        }
      }
    }

    const vertexData = new VertexData();
    vertexData.positions = positions;
    vertexData.indices = indices;
    vertexData.normals = normals;

    const dress = new Mesh('dress', scene);
    vertexData.applyToMesh(dress);

    return dress;
  }

  private generateGenericClothingMesh(measurements: BodyMeasurements, scene: Scene): Mesh {
    return this.generateShirtMesh(measurements, scene);
  }

  private scaleClothingToMeasurements(
    clothingMesh: Mesh,
    clothingItem: ClothingItem,
    measurements: BodyMeasurements
  ): void {
    const baseSize = clothingItem.sizes.find(s => s.size === 'M') || clothingItem.sizes[0];
    if (!baseSize) return;

    const scaleFactors = {
      x: measurements.chest / (baseSize.measurements.chest || 90),
      y: measurements.height / 170,
      z: measurements.waist / (baseSize.measurements.waist || 80),
    };

    clothingMesh.scaling = new Vector3(
      scaleFactors.x,
      scaleFactors.y,
      scaleFactors.z
    );
  }

  private applyClothingMaterial(
    clothingMesh: Mesh,
    clothingItem: ClothingItem,
    scene: Scene
  ): void {
    const material = new StandardMaterial(`material_${clothingItem.id}`, scene);
    
    const materialColors = {
      cotton: new Color3(0.9, 0.9, 0.8),
      denim: new Color3(0.2, 0.3, 0.6),
      silk: new Color3(0.95, 0.95, 0.9),
      wool: new Color3(0.7, 0.7, 0.6),
      polyester: new Color3(0.8, 0.8, 0.8),
    };

    const materialName = clothingItem.material.name.toLowerCase() as keyof typeof materialColors;
    material.diffuseColor = materialColors[materialName] || materialColors.cotton;
    
    material.specularColor = new Color3(0.1, 0.1, 0.1);
    
    if (clothingItem.material.properties.stretch) {
      material.emissiveColor = new Color3(0.05, 0.05, 0.05);
    }

    clothingMesh.material = material;
  }

  async simulateClothFitting(
    clothingMesh: Mesh,
    avatarMesh: Mesh,
    scene: Scene
  ): Promise<void> {
    if (!scene.isPhysicsEnabled()) {
      console.warn('Physics not enabled for cloth simulation');
      return;
    }

    clothingMesh.physicsImpostor = new PhysicsImpostor(
      clothingMesh,
      PhysicsImpostor.MeshImpostor,
      { mass: 0.1, restitution: 0.1, friction: 0.8 },
      scene
    );

    avatarMesh.physicsImpostor = new PhysicsImpostor(
      avatarMesh,
      PhysicsImpostor.MeshImpostor,
      { mass: 0, restitution: 0.1, friction: 1.0 },
      scene
    );

    await this.animateClothSettling(clothingMesh, scene);
  }

  private async animateClothSettling(clothingMesh: Mesh, scene: Scene): Promise<void> {
    return new Promise((resolve) => {
      let settlingTime = 0;
      const maxSettlingTime = 3000;

      const settlingInterval = setInterval(() => {
        settlingTime += 16;

        if (settlingTime >= maxSettlingTime) {
          clearInterval(settlingInterval);
          resolve();
        }
      }, 16);
    });
  }

  analyzeFit(
    clothingMesh: Mesh,
    avatarMesh: Mesh,
    clothingItem: ClothingItem,
    measurements: BodyMeasurements
  ): FittingResult {
    const issues: FittingIssue[] = [];
    let fitQuality: 'excellent' | 'good' | 'fair' | 'poor' = 'good';
    let confidence = 0.8;

    const recommendedSize = this.calculateRecommendedSize(clothingItem, measurements);
    
    const clothingBounds = clothingMesh.getBoundingInfo();
    const avatarBounds = avatarMesh.getBoundingInfo();

    const clothingWidth = clothingBounds.maximum.x - clothingBounds.minimum.x;
    const avatarWidth = avatarBounds.maximum.x - avatarBounds.minimum.x;
    const widthRatio = clothingWidth / avatarWidth;

    if (widthRatio < 1.05) {
      issues.push({
        type: 'too_tight',
        severity: widthRatio < 1.02 ? 'major' : 'moderate',
        bodyPart: 'chest',
        description: 'Garment appears too tight across the chest'
      });
      fitQuality = widthRatio < 1.02 ? 'poor' : 'fair';
      confidence *= 0.9;
    } else if (widthRatio > 1.3) {
      issues.push({
        type: 'too_loose',
        severity: widthRatio > 1.5 ? 'major' : 'moderate',
        bodyPart: 'torso',
        description: 'Garment appears too loose overall'
      });
      fitQuality = widthRatio > 1.5 ? 'poor' : 'fair';
      confidence *= 0.9;
    }

    const clothingHeight = clothingBounds.maximum.y - clothingBounds.minimum.y;
    const avatarHeight = avatarBounds.maximum.y - avatarBounds.minimum.y;
    const heightRatio = clothingHeight / avatarHeight;

    if (clothingItem.category === 'shirt' && heightRatio > 0.4) {
      issues.push({
        type: 'length_issue',
        severity: 'minor',
        bodyPart: 'torso',
        description: 'Shirt length may be longer than typical'
      });
    }

    if (issues.length === 0) {
      fitQuality = 'excellent';
      confidence = 0.95;
    } else if (issues.every(issue => issue.severity === 'minor')) {
      fitQuality = 'good';
      confidence = 0.85;
    }

    return {
      clothingItemId: clothingItem.id,
      avatarId: 'current',
      recommendedSize,
      fitQuality,
      issues,
      confidence
    };
  }

  private calculateRecommendedSize(
    clothingItem: ClothingItem,
    measurements: BodyMeasurements
  ): string {
    let bestSize = clothingItem.sizes[0];
    let smallestDifference = Infinity;

    for (const size of clothingItem.sizes) {
      if (!size.measurements.chest) continue;

      const chestDifference = Math.abs(size.measurements.chest - measurements.chest);
      const waistDifference = size.measurements.waist 
        ? Math.abs(size.measurements.waist - measurements.waist) 
        : 0;

      const totalDifference = chestDifference + waistDifference;

      if (totalDifference < smallestDifference) {
        smallestDifference = totalDifference;
        bestSize = size;
      }
    }

    return bestSize.size;
  }

  private lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }
}