import {
  Scene,
  Mesh,
  MeshBuilder,
  Vector3,
  StandardMaterial,
  Color3,
  VertexData,
} from '@babylonjs/core';
import { BodyMeasurements } from '@types/index';

export class ImprovedAvatarGenerator {
  private scene: Scene | null = null;

  async generateMesh(measurements: BodyMeasurements, scene: Scene): Promise<Mesh> {
    this.scene = scene;

    // Create avatar group
    const avatar = new Mesh('avatar', scene);

    // Generate realistic human-like body parts
    const head = this.createHead(measurements, scene);
    const torso = this.createTorso(measurements, scene);
    const leftArm = this.createArm(measurements, scene, -1);
    const rightArm = this.createArm(measurements, scene, 1);
    const leftLeg = this.createLeg(measurements, scene, -1);
    const rightLeg = this.createLeg(measurements, scene, 1);

    // Parent all parts to avatar
    head.parent = avatar;
    torso.parent = avatar;
    leftArm.parent = avatar;
    rightArm.parent = avatar;
    leftLeg.parent = avatar;
    rightLeg.parent = avatar;

    // Apply skin material
    this.applySkinMaterial([head, torso, leftArm, rightArm, leftLeg, rightLeg], scene);

    // Scale based on height
    const heightScale = measurements.height / 170; // 170cm as average
    avatar.scaling = new Vector3(heightScale, heightScale, heightScale);

    return avatar;
  }

  private createHead(measurements: BodyMeasurements, scene: Scene): Mesh {
    const headSize = 0.12;
    const head = MeshBuilder.CreateSphere('head', {
      diameter: headSize,
      segments: 16
    }, scene);

    // Position head at top
    head.position.y = 0.85;

    return head;
  }

  private createTorso(measurements: BodyMeasurements, scene: Scene): Mesh {
    // Calculate torso dimensions from measurements
    const chestWidth = measurements.chest / 100 * 0.8;
    const waistWidth = measurements.waist / 100 * 0.8;
    const torsoHeight = 0.5;

    // Create torso as scaled box with rounded edges
    const torso = MeshBuilder.CreateBox('torso', {
      width: chestWidth,
      height: torsoHeight,
      depth: 0.2
    }, scene);

    // Position torso
    torso.position.y = 0.45;

    // Add slight taper from chest to waist
    const positions = torso.getVerticesData('position');
    if (positions) {
      for (let i = 0; i < positions.length; i += 3) {
        const y = positions[i + 1];
        if (y < 0) { // Lower part (waist)
          const factor = waistWidth / chestWidth;
          positions[i] *= factor; // Scale X
          positions[i + 2] *= factor; // Scale Z
        }
      }
      torso.setVerticesData('position', positions);
    }

    return torso;
  }

  private createArm(measurements: BodyMeasurements, scene: Scene, side: number): Mesh {
    const armLength = measurements.armLength / 100 || 0.6;
    const armRadius = 0.04;

    // Create upper arm
    const upperArm = MeshBuilder.CreateCylinder('upperArm', {
      height: armLength * 0.5,
      diameterTop: armRadius * 2,
      diameterBottom: armRadius * 1.5
    }, scene);

    // Create forearm
    const foreArm = MeshBuilder.CreateCylinder('foreArm', {
      height: armLength * 0.5,
      diameterTop: armRadius * 1.5,
      diameterBottom: armRadius * 1.2
    }, scene);

    // Create hand
    const hand = MeshBuilder.CreateSphere('hand', {
      diameter: armRadius * 2
    }, scene);

    // Position arm parts
    const shoulderX = side * (measurements.shoulderWidth / 100 / 2 || 0.25);
    upperArm.position = new Vector3(shoulderX, 0.6, 0);
    upperArm.rotation.z = side * Math.PI / 8; // Slight outward angle

    foreArm.position = new Vector3(
      shoulderX + side * 0.1,
      0.6 - armLength * 0.25,
      0.05
    );
    foreArm.rotation.z = side * Math.PI / 6;

    hand.position = new Vector3(
      shoulderX + side * 0.15,
      0.6 - armLength * 0.5,
      0.1
    );

    // Combine arm parts
    const arm = Mesh.MergeMeshes([upperArm, foreArm, hand]) || upperArm;
    arm.name = side === -1 ? 'leftArm' : 'rightArm';

    return arm;
  }

  private createLeg(measurements: BodyMeasurements, scene: Scene, side: number): Mesh {
    const legLength = measurements.legLength / 100 || 0.8;
    const legRadius = 0.06;

    // Create thigh
    const thigh = MeshBuilder.CreateCylinder('thigh', {
      height: legLength * 0.5,
      diameterTop: legRadius * 2.5,
      diameterBottom: legRadius * 2
    }, scene);

    // Create shin
    const shin = MeshBuilder.CreateCylinder('shin', {
      height: legLength * 0.5,
      diameterTop: legRadius * 2,
      diameterBottom: legRadius * 1.5
    }, scene);

    // Create foot
    const foot = MeshBuilder.CreateBox('foot', {
      width: 0.08,
      height: 0.04,
      depth: 0.2
    }, scene);

    // Position leg parts
    const hipX = side * (measurements.hips / 100 / 4 || 0.1);

    thigh.position = new Vector3(hipX, 0.05, 0);
    shin.position = new Vector3(hipX, 0.05 - legLength * 0.25, 0);
    foot.position = new Vector3(hipX, 0.05 - legLength * 0.5 - 0.02, 0.08);

    // Combine leg parts
    const leg = Mesh.MergeMeshes([thigh, shin, foot]) || thigh;
    leg.name = side === -1 ? 'leftLeg' : 'rightLeg';

    return leg;
  }

  private applySkinMaterial(meshes: Mesh[], scene: Scene): void {
    const skinMaterial = new StandardMaterial('skinMaterial', scene);
    skinMaterial.diffuseColor = new Color3(0.95, 0.8, 0.7); // Skin tone
    skinMaterial.specularColor = new Color3(0.1, 0.1, 0.1);
    skinMaterial.roughness = 0.8;

    meshes.forEach(mesh => {
      mesh.material = skinMaterial;
    });
  }
}

// Enhanced avatar with better proportions and materials
export class HumanoidAvatarGenerator {
  async generateRealisticAvatar(measurements: BodyMeasurements, scene: Scene): Promise<Mesh> {
    const avatar = new Mesh('humanAvatar', scene);

    // Create base human shape using measurements
    const bodyMesh = this.createHumanoidBody(measurements, scene);
    bodyMesh.parent = avatar;

    // Apply realistic materials
    this.applyHumanMaterials(bodyMesh, scene);

    return avatar;
  }

  private createHumanoidBody(measurements: BodyMeasurements, scene: Scene): Mesh {
    // Create simplified but realistic human silhouette
    const bodyPoints = this.generateHumanSilhouette(measurements);

    // Create mesh from points using lathe
    const body = MeshBuilder.CreateLathe('humanBody', {
      shape: bodyPoints,
      tessellation: 16
    }, scene);

    return body;
  }

  private generateHumanSilhouette(measurements: BodyMeasurements): Vector3[] {
    const height = Math.max(measurements.height / 100, 1.5); // Minimum height
    const chest = Math.max(measurements.chest / 100 / (2 * Math.PI), 0.2);
    const waist = Math.max(measurements.waist / 100 / (2 * Math.PI), 0.15);
    const hips = Math.max(measurements.hips / 100 / (2 * Math.PI), 0.2);

    // Generate human silhouette points from bottom to top with safe values
    return [
      new Vector3(0, 0, 0),                              // Feet
      new Vector3(Math.min(hips * 0.4, 0.15), height * 0.1, 0),     // Ankles
      new Vector3(Math.min(hips * 0.5, 0.2), height * 0.3, 0),      // Calves
      new Vector3(Math.min(hips * 0.6, 0.25), height * 0.5, 0),     // Knees
      new Vector3(Math.min(hips * 0.8, 0.3), height * 0.7, 0),      // Thighs
      new Vector3(Math.min(hips, 0.35), height * 0.8, 0),           // Hips
      new Vector3(Math.min(waist, 0.3), height * 0.85, 0),          // Waist
      new Vector3(Math.min(chest, 0.4), height * 0.92, 0),          // Chest
      new Vector3(Math.min(chest * 0.8, 0.35), height * 0.96, 0),   // Shoulders
      new Vector3(Math.min(chest * 0.4, 0.2), height * 0.98, 0),    // Neck
      new Vector3(Math.min(chest * 0.3, 0.15), height, 0),          // Head
    ];
  }

  private applyHumanMaterials(mesh: Mesh, scene: Scene): void {
    const material = new StandardMaterial('humanMaterial', scene);
    material.diffuseColor = new Color3(0.9, 0.75, 0.65);
    material.specularColor = new Color3(0.2, 0.2, 0.2);
    mesh.material = material;
  }
}