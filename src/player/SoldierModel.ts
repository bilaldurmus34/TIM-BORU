import {
  Color3,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
  TransformNode,
  UniversalCamera,
  Vector3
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

    const camoMat = new StandardMaterial('camoMat', scene);
    camoMat.diffuseColor = new Color3(0.24, 0.31, 0.22);

    const gearMat = new StandardMaterial('gearMat', scene);
    gearMat.diffuseColor = new Color3(0.14, 0.16, 0.14);

    const skinMat = new StandardMaterial('skinMat', scene);
    skinMat.diffuseColor = new Color3(0.76, 0.58, 0.45);

    // Gövde, Hücum Yeleği ve Sırt Çantası
    const torso = MeshBuilder.CreateBox('torso', { width: 0.48, height: 0.62, depth: 0.28 }, scene);
    torso.parent = this.bodyGroup;
    torso.position.y = 1.15;
    torso.material = camoMat;

    const vest = MeshBuilder.CreateBox('vest', { width: 0.52, height: 0.48, depth: 0.33 }, scene);
    vest.parent = this.bodyGroup;
    vest.position.y = 1.18;
    vest.material = gearMat;

    const pack = MeshBuilder.CreateBox('backpack', { width: 0.36, height: 0.45, depth: 0.22 }, scene);
    pack.parent = this.bodyGroup;
    pack.position.set(0, 1.2, -0.22);
    pack.material = gearMat;

    // Kafa ve Taktik Kask
    const head = MeshBuilder.CreateSphere('head', { diameter: 0.24 }, scene);
    head.parent = this.bodyGroup;
    head.position.y = 1.62;
    head.material = skinMat;

    const helmet = MeshBuilder.CreateSphere('helmet', { diameter: 0.28, slice: 0.55 }, scene);
    helmet.parent = this.bodyGroup;
    helmet.position.y = 1.65;
    helmet.material = gearMat;

    // Eklemli Bacaklar
    this.leftLeg = this.createLimb('leftLeg', -0.14, 0.84, 0.78, camoMat);
    this.rightLeg = this.createLimb('rightLeg', 0.14, 0.84, 0.78, camoMat);

    // Eklemli Kollar
    this.leftArm = this.createLimb('leftArm', -0.31, 1.4, 0.56, camoMat);
    this.rightArm = this.createLimb('rightArm', 0.31, 1.4, 0.56, camoMat);

    // 3D MPT-76 Tüfek Modeli
    this.weaponRoot = new TransformNode('mpt76Root', scene);
    this.weaponRoot.parent = this.rightArm;
    this.weaponRoot.position.set(0, -0.45, 0.28);

    const gunMat = new StandardMaterial('gunMat', scene);
    gunMat.diffuseColor = new Color3(0.1, 0.1, 0.11);

    const receiver = MeshBuilder.CreateBox('receiver', { width: 0.07, height: 0.12, depth: 0.65 }, scene);
    receiver.parent = this.weaponRoot;
    receiver.material = gunMat;

    const barrel = MeshBuilder.CreateCylinder('barrel', { diameter: 0.025, height: 0.38 }, scene);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, 0.45);
    barrel.parent = this.weaponRoot;
    barrel.material = gunMat;

    const mag = MeshBuilder.CreateBox('mag', { width: 0.05, height: 0.18, depth: 0.09 }, scene);
    mag.position.set(0, -0.11, 0.08);
    mag.rotation.x = 0.2;
    mag.parent = this.weaponRoot;
    mag.material = gunMat;

    // Namlu Parlaması (Muzzle Flash)
    this.muzzleFlash = MeshBuilder.CreateSphere('muzzleFlash', { diameter: 0.16 }, scene);
    this.muzzleFlash.parent = this.weaponRoot;
    this.muzzleFlash.position.set(0, 0.02, 0.66);
    const flashMat = new StandardMaterial('flashMat', scene);
    flashMat.emissiveColor = new Color3(1, 0.75, 0.2);
    this.muzzleFlash.material = flashMat;
    this.muzzleFlash.isVisible = false;

    this.setAllUnpickable();
  }

  private createLimb(name: string, x: number, y: number, len: number, mat: StandardMaterial): TransformNode {
    const pivot = new TransformNode(name, this.scene);
    pivot.parent = this.bodyGroup;
    pivot.position.set(x, y, 0);

    const mesh = MeshBuilder.CreateBox(`${name}Mesh`, { width: 0.14, height: len, depth: 0.14 }, this.scene);
    mesh.parent = pivot;
    mesh.position.y = -len / 2;
    mesh.material = mat;
    return pivot;
  }

  private setAllUnpickable(): void {
    this.root.getChildMeshes().forEach((m) => (m.isPickable = false));
  }

  public setPerspective(mode: 'FPS' | 'TPS', camera: UniversalCamera): void {
    const isTps = mode === 'TPS';
    this.bodyGroup.getChildMeshes().forEach((m) => (m.isVisible = isTps));

    if (isTps) {
      this.weaponRoot.parent = this.rightArm;
      this.weaponRoot.position.set(0, -0.45, 0.28);
      this.weaponRoot.rotation.set(0, 0, 0);
    } else {
      // FPS modunda silahı kameranın sağ alt görüş açısına yerleştir
      this.weaponRoot.parent = camera;
      this.weaponRoot.position.set(0.24, -0.22, 0.55);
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

    // FPS silah geri tepme ve nişan alma (ADS) pozisyonu
    if (this.weaponRoot.parent !== this.rightArm) {
      const targetX = isAiming ? 0.0 : 0.24;
      const targetY = isAiming ? -0.15 : -0.22;
      this.weaponRoot.position.x += (targetX - this.weaponRoot.position.x) * Math.min(1, dt * 14);
      this.weaponRoot.position.y += (targetY - this.weaponRoot.position.y) * Math.min(1, dt * 14);
      this.weaponRoot.position.z = 0.55 - this.recoilKick;
    }
  }
}
