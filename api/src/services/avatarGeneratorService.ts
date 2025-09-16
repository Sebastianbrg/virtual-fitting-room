import { BodyMeasurements } from '../models/Avatar';

export class AvatarGeneratorService {
  async generateMesh(measurements: BodyMeasurements): Promise<Buffer> {
    // For development, return a simple mock mesh data
    const mockMeshData = {
      vertices: this.generateVertices(measurements),
      indices: this.generateIndices(),
      normals: this.generateNormals(),
      uvs: this.generateUVs(),
      metadata: {
        measurements,
        generated: new Date().toISOString(),
        version: '1.0'
      }
    };

    return Buffer.from(JSON.stringify(mockMeshData));
  }

  private generateVertices(measurements: BodyMeasurements): number[] {
    const height = measurements.height / 100;
    const chestRadius = measurements.chest / (2 * Math.PI * 100);
    const waistRadius = measurements.waist / (2 * Math.PI * 100);
    const hipRadius = measurements.hips / (2 * Math.PI * 100);

    const vertices: number[] = [];
    const segments = 16;
    const heightSegments = 10;

    // Generate body vertices
    for (let h = 0; h <= heightSegments; h++) {
      const y = height * (h / heightSegments);
      let radius: number;

      // Body proportions
      if (h < 2) {
        radius = hipRadius;
      } else if (h < 6) {
        const t = (h - 2) / 4;
        radius = hipRadius + (waistRadius - hipRadius) * t;
      } else if (h < 8) {
        const t = (h - 6) / 2;
        radius = waistRadius + (chestRadius - waistRadius) * t;
      } else {
        radius = chestRadius * (1 - (h - 8) * 0.1);
      }

      for (let s = 0; s < segments; s++) {
        const theta = (s / segments) * Math.PI * 2;
        const x = Math.cos(theta) * radius;
        const z = Math.sin(theta) * radius;
        
        vertices.push(x, y, z);
      }
    }

    return vertices;
  }

  private generateIndices(): number[] {
    const indices: number[] = [];
    const segments = 16;
    const heightSegments = 10;

    for (let h = 0; h < heightSegments; h++) {
      for (let s = 0; s < segments; s++) {
        const current = h * segments + s;
        const next = h * segments + ((s + 1) % segments);
        const below = (h + 1) * segments + s;
        const belowNext = (h + 1) * segments + ((s + 1) % segments);

        // Two triangles per quad
        indices.push(current, below, next);
        indices.push(next, below, belowNext);
      }
    }

    return indices;
  }

  private generateNormals(): number[] {
    // Generate simple outward-facing normals
    const normals: number[] = [];
    const segments = 16;
    const heightSegments = 10;

    for (let h = 0; h <= heightSegments; h++) {
      for (let s = 0; s < segments; s++) {
        const theta = (s / segments) * Math.PI * 2;
        const x = Math.cos(theta);
        const y = 0.1; // Slight upward bias
        const z = Math.sin(theta);
        
        // Normalize
        const length = Math.sqrt(x * x + y * y + z * z);
        normals.push(x / length, y / length, z / length);
      }
    }

    return normals;
  }

  private generateUVs(): number[] {
    const uvs: number[] = [];
    const segments = 16;
    const heightSegments = 10;

    for (let h = 0; h <= heightSegments; h++) {
      const v = h / heightSegments;
      for (let s = 0; s < segments; s++) {
        const u = s / segments;
        uvs.push(u, v);
      }
    }

    return uvs;
  }
}