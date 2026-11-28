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
  private isWalking = false;

  constructor(private readonly scene: Scene, parentAnchor: TransformNode, onLoaded?: (meshes: AbstractMesh[]) => void) {
    this.root = new TransformNode('soldierRoot', scene);
    this.root.parent = parentAnchor;

    this.bodyGroup = new TransformNode('bodyGroup', scene);
    this.bodyGroup.parent = this.root;

    const camoTex = new DynamicTexture('camoTex', { width: 128, height: 128 }, scene, false);
    const ctx = camoTex.getContext();
    ctx.fillStyle = '#2d3b26';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1e2819' : '#465239';
      ctx.beginPath();
      ctx.arc((i * 37) % 128, (i * 73) % 128, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    camoTex.update();

    const camoMat = new PBRMaterial('camoPBR', scene);
    camoMat.albedoTexture = camoTex;
    camoMat.roughness = 0.85;

    const gearMat = new PBRMaterial('gearPBR', scene);
    gearMat.albedoColor = new Color3(0.11, 0.12, 0.11);
    gearMat.roughness = 0.55;
    gearMat.metallic = 0.25;

    const skinMat = new PBRMaterial('skinPBR', scene);
    skinMat.albedoColor = new Color3(0.76, 0.57, 0.44);
    skinMat.roughness = 0.7;

    const gunMat = new PBRMaterial('gunMetalPBR', scene);
    gunMat.albedoColor = new Color3(0.08, 0.09, 0.1);
    gunMat.roughness = 0.28;
    gunMat.metallic = 0.9;

    // Gövde, Hücum Yeleği, Sırt Çantası, Kask & Vizör
    const torso = MeshBuilder.CreateCylinder('torso', { diameterTop: 0.46, diameterBottom: 0.36, height: 0.62, tessellation: 16 }, scene);
    torso.parent = this.bodyGroup;
    torso.position.y = 1.15;
    torso.material = camoMat;

    const vest = MeshBuilder.CreateCylinder('vest', { diameterTop: 0.5, diameterBottom: 0.43, height: 0.46, tessellation: 16 }, scene);
    vest.parent = this.bodyGroup;
    vest.position.y = 1.18;
    vest.material = gearMat;

    const pack = MeshBuilder.CreateBox('pack', { width: 0.34, height: 0.44, depth: 0.2 }, scene);
    pack.parent = this.bodyGroup;
    pack.position.set(0, 1.2, -0.22);
    pack.material = gearMat;

    const head = MeshBuilder.CreateSphere('head', { diameter: 0.24, segments: 16 }, scene);
    head.parent = this.bodyGroup;
    head.position.y = 1.62;
    head.material = skinMat;

    const helmet = MeshBuilder.CreateSphere('helmet', { diameter: 0.28, slice: 0.58, segments: 16 }, scene);
    helmet.parent = this.bodyGroup;
    helmet.position.y = 1.65;
    helmet.material = gearMat;

    const visor = MeshBuilder.CreateBox('visor', { width: 0.19, height: 0.055, depth: 0.06 }, scene);
    visor.parent = this.bodyGroup;
    visor.position.set(0, 1.63, 0.11);
    visor.material = gunMat;

    this.leftLeg = this.createLimb('leftLeg', -0.13, 0.85, 0.78, 0.14, camoMat, gearMat);
    this.rightLeg = this.createLimb('rightLeg', 0.13, 0.85, 0.78, 0.14, camoMat, gearMat);
    this.leftArm = this.createLimb('leftArm', -0.3, 1.4, 0.55, 0.11, camoMat, gearMat);
    this.rightArm = this.createLimb('rightArm', 0.3, 1.4, 0.55, 0.11, camoMat, gearMat);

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

    const scope = MeshBuilder.CreateCylinder('gunScope', { diameter: 0.04, height: 0.2 }, scene);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.07, 0.04);
    scope.parent = this.weaponRoot;
    scope.material = gunMat;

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

    this.loadHumanCharacter(onLoaded);
  }

  private createLimb(name: string, x: number, y: number, len: number, thick: number, limbMat: PBRMaterial, bootMat: PBRMaterial): TransformNode {
    const pivot = new TransformNode(name, this.scene);
    pivot.parent = this.bodyGroup;
    pivot.position.set(x, y, 0);

    const tube = MeshBuilder.CreateCylinder(`${name}Tube`, { diameterTop: thick, diameterBottom: thick * 0.82, height: len, tessellation: 12 }, this.scene);
    tube.parent = pivot;
    tube.position.y = -len / 2;
    tube.material = limbMat;

    const boot = MeshBuilder.CreateBox(`${name}Boot`, { width: thick * 0.95, height: 0.14, depth: thick * 1.45 }, this.scene);
    boot.parent = pivot;
    boot.position.set(0, -len + 0.05, 0.02);
    boot.material = bootMat;
    return pivot;
  }

  private async loadHumanCharacter(onLoaded?: (meshes: AbstractMesh[]) => void): Promise<void> {
    try {
      const res = await SceneLoader.ImportMeshAsync(
        'him',
        'https://babylonjs.com',
        'Dude.babylon',
        this.scene
      );
      const dude = res.meshes.at(0);
      if (!dude) return;

      this.bodyGroup.dispose();
      dude.parent = this.root;
      dude.scaling = new Vector3(0.026, 0.026, 0.026);
      dude.rotation.y = Math.PI;

      this.weaponRoot.parent = this.root;
      this.weaponRoot.position.set(0.24, 1.22, 0.34);

      this.riggedMeshes = res.meshes;
      this.hasRigged = true;
      this.riggedMeshes.forEach((m) => (m.isPickable = false));

      if (res.skeletons.length > 0) {
        this.scene.beginAnimation(res.skeletons.at(0)!, 0, 100, true, 1.0);
        this.isWalking = true;
      }
      onLoaded?.(this.riggedMeshes);
    } catch {
      // Dış sunucu erişilemezse kamuflajlı komando modeli aktif kalır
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
      this.weaponRoot.position.set(this.hasRigged ? 0.24 : 0, this.hasRigged ? 1.22 : -0.45, this.hasRigged ? 0.34 : 0.28);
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

    const skel = this.scene.skeletons.at(0);
    if (this.hasRigged && skel) {
      if (speed > 0.25 && !this.isWalking) {
        this.scene.beginAnimation(skel, 0, 100, true, speed > 7.5 ? 1.4 : 1.0);
        this.isWalking = true;
      } else if (speed <= 0.25 && this.isWalking) {
        this.scene.stopAnimation(skel);
        this.isWalking = false;
      }
    } else if (!this.bodyGroup.isDisposed()) {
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
