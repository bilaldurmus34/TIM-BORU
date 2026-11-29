import {
  AbstractMesh,
  Color3,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  PBRMaterial,
  Scene,
  SceneLoader,
  StandardMaterial,
  TransformNode,
  UniversalCamera,
  Vector3
} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

export class SoldierModel {
  public readonly root: TransformNode;
  private readonly bodyGroup: TransformNode;
  private readonly leftArm: TransformNode;
  private readonly rightArm: TransformNode;
  private readonly leftLeg: TransformNode;
  private readonly rightLeg: TransformNode;
  private riggedMeshes: AbstractMesh[] = [];
  private hasRigged = false;

  private readonly weaponRoot: TransformNode;
  private readonly muzzleFlash: Mesh;
  private walkPhase = 0;
  private recoilKick = 0;

  constructor(private readonly scene: Scene, parentAnchor: TransformNode, onLoaded?: (meshes: AbstractMesh[]) => void) {
    this.root = new TransformNode('soldierRoot', scene);
    this.root.parent = parentAnchor;

    this.bodyGroup = new TransformNode('bodyGroup', scene);
    this.bodyGroup.parent = this.root;

    const camoTex = new DynamicTexture('camoTex', { width: 128, height: 128 }, scene, false);
    const ctx = camoTex.getContext();
    ctx.fillStyle = '#2d3b26';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1b2416' : '#4a593b';
      ctx.beginPath();
      ctx.arc((i * 37) % 128, (i * 73) % 128, 13, 0, Math.PI * 2);
      ctx.fill();
    }
    camoTex.update();

    const camoMat = new PBRMaterial('camoPBR', scene);
    camoMat.albedoTexture = camoTex;
    camoMat.roughness = 0.82;

    const gearMat = new PBRMaterial('gearPBR', scene);
    gearMat.albedoColor = new Color3(0.11, 0.12, 0.11);
    gearMat.roughness = 0.55;

    const skinMat = new PBRMaterial('skinPBR', scene);
    skinMat.albedoColor = new Color3(0.78, 0.58, 0.45);
    skinMat.roughness = 0.65;

    const gunMat = new PBRMaterial('gunMetalPBR', scene);
    gunMat.albedoColor = new Color3(0.08, 0.09, 0.1);
    gunMat.roughness = 0.28;
    gunMat.metallic = 0.9;

    // Anatomik Gövde, Omuzlar, Kask, Yüz ve Eklem Uzuvları
    const torso = MeshBuilder.CreateCylinder('torso', { diameterTop: 0.44, diameterBottom: 0.34, height: 0.6, tessellation: 18 }, scene);
    torso.parent = this.bodyGroup;
    torso.position.y = 1.16;
    torso.material = camoMat;

    const vest = MeshBuilder.CreateCylinder('vest', { diameterTop: 0.48, diameterBottom: 0.41, height: 0.44, tessellation: 18 }, scene);
    vest.parent = this.bodyGroup;
    vest.position.y = 1.2;
    vest.material = gearMat;

    const head = MeshBuilder.CreateSphere('head', { diameter: 0.23, segments: 18 }, scene);
    head.parent = this.bodyGroup;
    head.position.y = 1.62;
    head.material = skinMat;

    const helmet = MeshBuilder.CreateSphere('helmet', { diameter: 0.27, slice: 0.58, segments: 18 }, scene);
    helmet.parent = this.bodyGroup;
    helmet.position.y = 1.65;
    helmet.material = gearMat;

    const visor = MeshBuilder.CreateBox('visor', { width: 0.18, height: 0.05, depth: 0.06 }, scene);
    visor.parent = this.bodyGroup;
    visor.position.set(0, 1.63, 0.11);
    visor.material = gunMat;

    this.leftLeg = this.createLimb('leftLeg', -0.12, 0.86, 0.78, 0.13, camoMat, gearMat);
    this.rightLeg = this.createLimb('rightLeg', 0.12, 0.86, 0.78, 0.13, camoMat, gearMat);
    this.leftArm = this.createLimb('leftArm', -0.28, 1.4, 0.54, 0.1, camoMat, skinMat);
    this.rightArm = this.createLimb('rightArm', 0.28, 1.4, 0.54, 0.1, camoMat, skinMat);

    // MPT-76 Tüfek
    this.weaponRoot = new TransformNode('mpt76Root', scene);
    this.weaponRoot.parent = this.rightArm;
    this.weaponRoot.position.set(0, -0.45, 0.28);

    const body = MeshBuilder.CreateBox('gunBody', { width: 0.05, height: 0.09, depth: 0.56 }, scene);
    body.parent = this.weaponRoot;
    body.material = gunMat;

    const barrel = MeshBuilder.CreateCylinder('gunBarrel', { diameter: 0.02, height: 0.38 }, scene);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.015, 0.44);
    barrel.parent = this.weaponRoot;
    barrel.material = gunMat;

    this.muzzleFlash = MeshBuilder.CreateSphere('muzzleFlash', { diameter: 0.2 }, scene);
    this.muzzleFlash.parent = this.weaponRoot;
    this.muzzleFlash.position.set(0, 0.015, 0.66);
    const fMat = new StandardMaterial('flashMat', scene);
    fMat.emissiveColor = new Color3(1, 0.72, 0.15);
    this.muzzleFlash.material = fMat;
    this.muzzleFlash.isVisible = false;

    const initialMeshes = this.root.getChildMeshes();
    initialMeshes.forEach((m) => (m.isPickable = false));
    onLoaded?.(initialMeshes);

    this.tryLoadGlbHuman(onLoaded);
  }

  private createLimb(name: string, x: number, y: number, len: number, thick: number, limbMat: PBRMaterial, tipMat: PBRMaterial): TransformNode {
    const pivot = new TransformNode(name, this.scene);
    pivot.parent = this.bodyGroup;
    pivot.position.set(x, y, 0);

    const shoulder = MeshBuilder.CreateSphere(`${name}Joint`, { diameter: thick * 1.15, segments: 12 }, this.scene);
    shoulder.parent = pivot;
    shoulder.material = limbMat;

    const tube = MeshBuilder.CreateCylinder(`${name}Tube`, { diameterTop: thick, diameterBottom: thick * 0.82, height: len, tessellation: 14 }, this.scene);
    tube.parent = pivot;
    tube.position.y = -len / 2;
    tube.material = limbMat;

    const tip = MeshBuilder.CreateBox(`${name}Tip`, { width: thick * 0.95, height: 0.14, depth: thick * 1.4 }, this.scene);
    tip.parent = pivot;
    tip.position.set(0, -len + 0.05, 0.02);
    tip.material = tipMat;
    return pivot;
  }

  private async tryLoadGlbHuman(onLoaded?: (meshes: AbstractMesh[]) => void): Promise<void> {
    try {
      const res = await SceneLoader.ImportMeshAsync(
        '',
        'https://githubusercontent.com',
        'CesiumMan.glb',
        this.scene
      );
      const glbRoot = res.meshes.at(0);
      if (!glbRoot) return;

      this.bodyGroup.dispose();
      glbRoot.parent = this.root;
      glbRoot.scaling = new Vector3(1.05, 1.05, 1.05);
      glbRoot.rotation.y = Math.PI;

      this.weaponRoot.parent = this.root;
      this.weaponRoot.position.set(0.22, 1.18, 0.34);

      this.riggedMeshes = res.meshes;
      this.hasRigged = true;
      this.riggedMeshes.forEach((m) => (m.isPickable = false));
      onLoaded?.(this.riggedMeshes);
    } catch {
      // Çevrimdışıysa eklemli kamuflaj komando modeli aktif kalır
    }
  }

  public setPerspective(mode: 'FPS' | 'TPS', camera: UniversalCamera): void {
    const isTps = mode === 'TPS';
    if (this.hasRigged) {
      this.riggedMeshes.forEach((m) => (m.isVisible = isTps));
    } else if (!this.bodyGroup.isDisposed()) {
      this.bodyGroup.getChildMeshes().forEach((m) => (m.isVisible = isTps));
    }

    if (isTps) {
      this.weaponRoot.parent = this.hasRigged ? this.root : this.rightArm;
      this.weaponRoot.position.set(this.hasRigged ? 0.22 : 0, this.hasRigged ? 1.18 : -0.45, this.hasRigged ? 0.34 : 0.28);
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
    this.root.scaling.y = stanceScaleY;
    this.recoilKick = Math.max(0, this.recoilKick - dt * 0.6);

    if (!this.hasRigged && !this.bodyGroup.isDisposed()) {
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
    }

    if (this.weaponRoot.parent !== this.rightArm && this.weaponRoot.parent !== this.root) {
      const tx = isAiming ? 0.0 : 0.22;
      const ty = isAiming ? -0.135 : -0.2;
      this.weaponRoot.position.x += (tx - this.weaponRoot.position.x) * Math.min(1, dt * 14);
      this.weaponRoot.position.y += (ty - this.weaponRoot.position.y) * Math.min(1, dt * 14);
      this.weaponRoot.position.z = 0.52 - this.recoilKick;
    }
  }
}
