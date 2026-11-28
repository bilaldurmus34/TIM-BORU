import {
  Color3,
  Mesh,
  MeshBuilder,
  PBRMaterial,
  Scene,
  StandardMaterial,
  TransformNode,
  UniversalCamera
} from '@babylonjs/core';

export class SoldierModel {
  public readonly root: TransformNode;
  private readonly bodyGroup: TransformNode;
  private readonly leftArm: TransformNode;
  private readonly rightArm: TransformNode;
  private readonly leftLeg: TransformNode;
  private readonly rightLeg: TransformNode;
  private readonly weaponRoot: TransformNode;
  private readonly muzzleFlash: Mesh;

  private walkPhase = 0;
  private recoilKick = 0;

  constructor(private readonly scene: Scene, parentAnchor: TransformNode) {
    this.root = new TransformNode('soldierRoot', scene);
    this.root.parent = parentAnchor;

    this.bodyGroup = new TransformNode('soldierBody', scene);
    this.bodyGroup.parent = this.root;

    // PBR Kumaş ve Taktik Ekipman Materyalleri
    const uniformMat = new PBRMaterial('uniformPBR', scene);
    uniformMat.albedoColor = new Color3(0.18, 0.24, 0.16);
    uniformMat.roughness = 0.85;
    uniformMat.metallic = 0.05;

    const vestMat = new PBRMaterial('vestPBR', scene);
    vestMat.albedoColor = new Color3(0.11, 0.13, 0.11);
    vestMat.roughness = 0.65;
    vestMat.metallic = 0.2;

    const metalMat = new PBRMaterial('metalPBR', scene);
    metalMat.albedoColor = new Color3(0.08, 0.09, 0.1);
    metalMat.roughness = 0.32;
    metalMat.metallic = 0.88;

    const skinMat = new PBRMaterial('skinPBR', scene);
    skinMat.albedoColor = new Color3(0.76, 0.56, 0.44);
    skinMat.roughness = 0.72;

    // Anatomik Gövde ve Balistik Plakalı Yelek
    const torso = MeshBuilder.CreateCylinder('torso', { diameterTop: 0.44, diameterBottom: 0.36, height: 0.62, tessellation: 14 }, scene);
    torso.parent = this.bodyGroup;
    torso.position.y = 1.15;
    torso.material = uniformMat;

    const vest = MeshBuilder.CreateCylinder('vest', { diameterTop: 0.48, diameterBottom: 0.42, height: 0.46, tessellation: 14 }, scene);
    vest.parent = this.bodyGroup;
    vest.position.y = 1.18;
    vest.material = vestMat;

    const pack = MeshBuilder.CreateCylinder('pack', { diameter: 0.32, height: 0.44, tessellation: 12 }, scene);
    pack.parent = this.bodyGroup;
    pack.position.set(0, 1.2, -0.2);
    pack.material = vestMat;

    // Kafa, Kask ve Taktik Vizör
    const head = MeshBuilder.CreateSphere('head', { diameter: 0.23, segments: 14 }, scene);
    head.parent = this.bodyGroup;
    head.position.y = 1.61;
    head.material = skinMat;

    const helmet = MeshBuilder.CreateSphere('helmet', { diameter: 0.27, slice: 0.58, segments: 16 }, scene);
    helmet.parent = this.bodyGroup;
    helmet.position.y = 1.64;
    helmet.material = vestMat;

    const visor = MeshBuilder.CreateBox('visor', { width: 0.19, height: 0.055, depth: 0.06 }, scene);
    visor.parent = this.bodyGroup;
    visor.position.set(0, 1.62, 0.11);
    visor.material = metalMat;

    // Silindirik Anatomik Kollar & Bacaklar + Botlar
    this.leftLeg = this.createLimb('leftLeg', -0.12, 0.85, 0.76, 0.13, uniformMat, vestMat);
    this.rightLeg = this.createLimb('rightLeg', 0.12, 0.85, 0.76, 0.13, uniformMat, vestMat);
    this.leftArm = this.createLimb('leftArm', -0.28, 1.4, 0.54, 0.1, uniformMat, vestMat);
    this.rightArm = this.createLimb('rightArm', 0.28, 1.4, 0.54, 0.1, uniformMat, vestMat);

    // Detaylı Dürbünlü & Susturuculu MPT-76
    this.weaponRoot = new TransformNode('mpt76Root', scene);
    this.weaponRoot.parent = this.rightArm;
    this.weaponRoot.position.set(0, -0.45, 0.28);

    const receiver = MeshBuilder.CreateBox('rec', { width: 0.055, height: 0.1, depth: 0.58 }, scene);
    receiver.parent = this.weaponRoot;
    receiver.material = metalMat;

    const barrel = MeshBuilder.CreateCylinder('barrel', { diameter: 0.022, height: 0.42, tessellation: 10 }, scene);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.015, 0.46);
    barrel.parent = this.weaponRoot;
    barrel.material = metalMat;

    const scope = MeshBuilder.CreateCylinder('scope', { diameter: 0.042, height: 0.22, tessellation: 12 }, scene);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.075, 0.05);
    scope.parent = this.weaponRoot;
    scope.material = metalMat;

    const mag = MeshBuilder.CreateBox('mag', { width: 0.04, height: 0.17, depth: 0.08 }, scene);
    mag.position.set(0, -0.1, 0.08);
    mag.rotation.x = 0.22;
    mag.parent = this.weaponRoot;
    mag.material = vestMat;

    this.muzzleFlash = MeshBuilder.CreateSphere('muzzleFlash', { diameter: 0.18 }, scene);
    this.muzzleFlash.parent = this.weaponRoot;
    this.muzzleFlash.position.set(0, 0.015, 0.69);
    const flashMat = new StandardMaterial('flashMat', scene);
    flashMat.emissiveColor = new Color3(1, 0.72, 0.18);
    this.muzzleFlash.material = flashMat;
    this.muzzleFlash.isVisible = false;

    this.root.getChildMeshes().forEach((m) => (m.isPickable = false));
  }

  private createLimb(name: string, x: number, y: number, len: number, thick: number, limbMat: PBRMaterial, tipMat: PBRMaterial): TransformNode {
    const pivot = new TransformNode(name, this.scene);
    pivot.parent = this.bodyGroup;
    pivot.position.set(x, y, 0);

    const tube = MeshBuilder.CreateCylinder(`${name}Tube`, { diameterTop: thick, diameterBottom: thick * 0.82, height: len, tessellation: 10 }, this.scene);
    tube.parent = pivot;
    tube.position.y = -len / 2;
    tube.material = limbMat;

    const tip = MeshBuilder.CreateBox(`${name}Tip`, { width: thick * 0.95, height: 0.14, depth: thick * 1.4 }, this.scene);
    tip.parent = pivot;
    tip.position.set(0, -len + 0.05, 0.02);
    tip.material = tipMat;
    return pivot;
  }

  public setPerspective(mode: 'FPS' | 'TPS', camera: UniversalCamera): void {
    const isTps = mode === 'TPS';
    this.bodyGroup.getChildMeshes().forEach((m) => (m.isVisible = isTps));

    if (isTps) {
      this.weaponRoot.parent = this.rightArm;
      this.weaponRoot.position.set(0, -0.45, 0.28);
      this.weaponRoot.rotation.set(0, 0, 0);
    } else {
      this.weaponRoot.parent = camera;
      this.weaponRoot.position.set(0.22, -0.2, 0.52);
      this.weaponRoot.rotation.set(0, 0, 0);
    }
    this.weaponRoot.getChildMeshes().forEach((m) => (m.isVisible = true));
    this.muzzleFlash.isVisible = false;
  }

  public triggerFireEffect(): void {
    this.recoilKick = 0.08;
    this.muzzleFlash.isVisible = true;
    setTimeout(() => (this.muzzleFlash.isVisible = false), 45);
  }

  public update(dt: number, speed: number, stanceScaleY: number, isAiming: boolean): void {
    this.bodyGroup.scaling.y = stanceScaleY;
    this.recoilKick = Math.max(0, this.recoilKick - dt * 0.6);

    if (speed > 0.2) {
      this.walkPhase += dt * speed * 1.8;
      const swing = Math.sin(this.walkPhase) * 0.55;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * 0.6;
      this.rightArm.rotation.x = -0.75 + swing * 0.25;
    } else {
      this.leftLeg.rotation.x *= 0.85;
      this.rightLeg.rotation.x *= 0.85;
      this.leftArm.rotation.x *= 0.85;
      this.rightArm.rotation.x = isAiming ? -1.1 : -0.65;
    }

    if (this.weaponRoot.parent !== this.rightArm) {
      const targetX = isAiming ? 0.0 : 0.22;
      const targetY = isAiming ? -0.135 : -0.2;
      this.weaponRoot.position.x += (targetX - this.weaponRoot.position.x) * Math.min(1, dt * 14);
      this.weaponRoot.position.y += (targetY - this.weaponRoot.position.y) * Math.min(1, dt * 14);
      this.weaponRoot.position.z = 0.52 - this.recoilKick;
    }
  }
}
