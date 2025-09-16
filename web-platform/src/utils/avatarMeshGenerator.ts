import {
  Scene,
  Mesh,
  MeshBuilder,
  Vector3,
  VertexData,
  VertexBuffer,
} from '@babylonjs/core';
import { BodyMeasurements } from '@types/index';

export class AvatarMeshGenerator {
  private scene: Scene | null = null;

  async generateMesh(measurements: BodyMeasurements, scene: Scene): Promise<Mesh> {
    this.scene = scene;
    
    const scaledMeasurements = this.convertToMeters(measurements);
    const bodyParts = this.generateBodyParts(scaledMeasurements);
    
    const avatarMesh = this.combineBodyParts(bodyParts, scene);
    this.smoothMesh(avatarMesh);
    
    return avatarMesh;
  }

  private convertToMeters(measurements: BodyMeasurements) {
    return {
      height: measurements.height / 100,
      chest: measurements.chest / 100,
      waist: measurements.waist / 100,
      hips: measurements.hips / 100,
      shoulderWidth: measurements.shoulderWidth / 100,
      armLength: measurements.armLength / 100,
      legLength: measurements.legLength / 100,
    };
  }

  private generateBodyParts(measurements: any) {
    const headRadius = measurements.height * 0.08;
    const neckHeight = measurements.height * 0.1;
    const torsoHeight = measurements.height * 0.4;
    const legHeight = measurements.legLength || measurements.height * 0.45;
    
    const chestRadius = measurements.chest / (2 * Math.PI);
    const waistRadius = measurements.waist / (2 * Math.PI);
    const hipRadius = measurements.hips / (2 * Math.PI);

    return {
      head: this.generateHead(headRadius, measurements.height - headRadius),
      torso: this.generateTorso(
        chestRadius,
        waistRadius,
        torsoHeight,
        measurements.shoulderWidth,
        measurements.height - neckHeight - torsoHeight
      ),
      arms: this.generateArms(
        measurements.shoulderWidth,
        measurements.armLength || measurements.height * 0.3,
        measurements.height - neckHeight - torsoHeight * 0.1
      ),
      legs: this.generateLegs(
        hipRadius,
        legHeight,
        measurements.height - neckHeight - torsoHeight
      ),
    };
  }

  private generateHead(radius: number, centerY: number): VertexData {
    const positions: number[] = [];
    const indices: number[] = [];
    const normals: number[] = [];

    const segments = 16;
    const rings = 8;

    for (let ring = 0; ring <= rings; ring++) {
      const phi = Math.PI * ring / rings;
      for (let segment = 0; segment < segments; segment++) {
        const theta = 2 * Math.PI * segment / segments;

        const x = radius * Math.sin(phi) * Math.cos(theta);
        const y = radius * Math.cos(phi) + centerY;
        const z = radius * Math.sin(phi) * Math.sin(theta);

        positions.push(x, y, z);

        const normal = new Vector3(x, y - centerY, z).normalize();
        normals.push(normal.x, normal.y, normal.z);

        if (ring < rings && segment < segments - 1) {
          const current = ring * segments + segment;
          const next = ring * segments + (segment + 1);
          const below = (ring + 1) * segments + segment;
          const belowNext = (ring + 1) * segments + (segment + 1);

          indices.push(current, next, below);
          indices.push(next, belowNext, below);
        }
      }
    }

    const vertexData = new VertexData();
    vertexData.positions = positions;
    vertexData.indices = indices;
    vertexData.normals = normals;

    return vertexData;
  }

  private generateTorso(
    chestRadius: number,
    waistRadius: number,
    height: number,
    shoulderWidth: number,
    baseY: number
  ): VertexData {
    const positions: number[] = [];
    const indices: number[] = [];
    const normals: number[] = [];

    const segments = 16;
    const heightSegments = 8;

    for (let heightIndex = 0; heightIndex <= heightSegments; heightIndex++) {
      const t = heightIndex / heightSegments;
      const y = baseY + height * t;
      
      const radius = this.lerp(waistRadius, chestRadius, t);
      const shoulderFactor = t > 0.7 ? (t - 0.7) / 0.3 : 0;
      const shoulderExpansion = shoulderFactor * shoulderWidth * 0.3;

      for (let segment = 0; segment < segments; segment++) {
        const theta = 2 * Math.PI * segment / segments;
        let x = radius * Math.cos(theta);
        const z = radius * Math.sin(theta);

        if (Math.abs(x) > radius * 0.7) {
          x += Math.sign(x) * shoulderExpansion;
        }

        positions.push(x, y, z);

        const normal = new Vector3(x, 0, z).normalize();
        normals.push(normal.x, normal.y, normal.z);

        if (heightIndex < heightSegments) {
          const current = heightIndex * segments + segment;
          const next = heightIndex * segments + ((segment + 1) % segments);
          const below = (heightIndex + 1) * segments + segment;
          const belowNext = (heightIndex + 1) * segments + ((segment + 1) % segments);

          indices.push(current, below, next);
          indices.push(next, below, belowNext);
        }
      }
    }

    const vertexData = new VertexData();
    vertexData.positions = positions;
    vertexData.indices = indices;
    vertexData.normals = normals;

    return vertexData;
  }

  private generateArms(shoulderWidth: number, armLength: number, shoulderY: number): VertexData {
    const positions: number[] = [];
    const indices: number[] = [];
    const normals: number[] = [];

    const armRadius = 0.04;
    const segments = 8;
    const lengthSegments = 10;

    for (const side of [-1, 1]) {
      const shoulderX = side * shoulderWidth * 0.5;
      const baseIndex = positions.length / 3;

      for (let lengthIndex = 0; lengthIndex <= lengthSegments; lengthIndex++) {
        const t = lengthIndex / lengthSegments;
        const armY = shoulderY - armLength * t * 0.7;
        const armX = shoulderX + side * armLength * t * 0.3;

        for (let segment = 0; segment < segments; segment++) {
          const theta = 2 * Math.PI * segment / segments;
          const offsetX = armRadius * Math.cos(theta) * 0.7;
          const offsetZ = armRadius * Math.sin(theta);

          positions.push(armX + offsetX, armY, offsetZ);

          const normal = new Vector3(offsetX, 0, offsetZ).normalize();
          normals.push(normal.x, normal.y, normal.z);

          if (lengthIndex < lengthSegments) {
            const current = baseIndex + lengthIndex * segments + segment;
            const next = baseIndex + lengthIndex * segments + ((segment + 1) % segments);
            const below = baseIndex + (lengthIndex + 1) * segments + segment;
            const belowNext = baseIndex + (lengthIndex + 1) * segments + ((segment + 1) % segments);

            indices.push(current, below, next);
            indices.push(next, below, belowNext);
          }
        }
      }
    }

    const vertexData = new VertexData();
    vertexData.positions = positions;
    vertexData.indices = indices;
    vertexData.normals = normals;

    return vertexData;
  }

  private generateLegs(hipRadius: number, legHeight: number, hipY: number): VertexData {
    const positions: number[] = [];
    const indices: number[] = [];
    const normals: number[] = [];

    const legRadius = 0.06;
    const segments = 8;
    const lengthSegments = 12;

    for (const side of [-1, 1]) {
      const legX = side * hipRadius * 0.3;
      const baseIndex = positions.length / 3;

      for (let lengthIndex = 0; lengthIndex <= lengthSegments; lengthIndex++) {
        const t = lengthIndex / lengthSegments;
        const legY = hipY - legHeight * t;

        for (let segment = 0; segment < segments; segment++) {
          const theta = 2 * Math.PI * segment / segments;
          const offsetX = legRadius * Math.cos(theta);
          const offsetZ = legRadius * Math.sin(theta);

          positions.push(legX + offsetX, legY, offsetZ);

          const normal = new Vector3(offsetX, 0, offsetZ).normalize();
          normals.push(normal.x, normal.y, normal.z);

          if (lengthIndex < lengthSegments) {
            const current = baseIndex + lengthIndex * segments + segment;
            const next = baseIndex + lengthIndex * segments + ((segment + 1) % segments);
            const below = baseIndex + (lengthIndex + 1) * segments + segment;
            const belowNext = baseIndex + (lengthIndex + 1) * segments + ((segment + 1) % segments);

            indices.push(current, below, next);
            indices.push(next, below, belowNext);
          }
        }
      }
    }

    const vertexData = new VertexData();
    vertexData.positions = positions;
    vertexData.indices = indices;
    vertexData.normals = normals;

    return vertexData;
  }

  private combineBodyParts(bodyParts: any, scene: Scene): Mesh {
    const avatar = new Mesh('avatar', scene);
    
    const combinedVertexData = new VertexData();
    let totalPositions: number[] = [];
    let totalIndices: number[] = [];
    let totalNormals: number[] = [];
    let indexOffset = 0;

    for (const [partName, partData] of Object.entries(bodyParts) as [string, VertexData][]) {
      if (partData.positions) {
        totalPositions.push(...partData.positions);
      }
      if (partData.normals) {
        totalNormals.push(...partData.normals);
      }
      if (partData.indices) {
        const adjustedIndices = partData.indices.map(index => index + indexOffset);
        totalIndices.push(...adjustedIndices);
        indexOffset += partData.positions!.length / 3;
      }
    }

    combinedVertexData.positions = totalPositions;
    combinedVertexData.indices = totalIndices;
    combinedVertexData.normals = totalNormals;

    combinedVertexData.applyToMesh(avatar);
    
    return avatar;
  }

  private smoothMesh(mesh: Mesh): void {
    const positions = mesh.getVerticesData(VertexBuffer.PositionKind);
    const indices = mesh.getIndices();
    
    if (!positions || !indices) return;

    VertexData.ComputeNormals(positions, indices, mesh.getVerticesData(VertexBuffer.NormalKind) || []);
  }

  private lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }
}