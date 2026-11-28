import {
  AbstractMesh,
  AnimationGroup,
  Color3,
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

const RIGGED_CHAR_BASE =
  'https://githubusercontent.com';

export class SoldierModel {
  public readonly root: TransformNode;
  private readonly fallbackBody: TransformNode;
  private riggedMeshes: AbstractMesh[] = [];
  private animGroups: AnimationGroup[] = [];
  private hasRigged = false;

  private readonly weaponRoot: TransformNode;
  private readonly muzzleFlash: Mesh;
  private recoilKick = 0;

  constructor(private readonly scene: Scene, parentAnchor: TransformNode, onLoaded?: (meshes: AbstractMesh[]) => void) {
    this.root = new TransformNode('soldierRoot', scene);
    this.root.parent = parentAnchor;

    this.fallbackBody = new TransformNode('fallbackBody', scene);
    this.fallbackBody.parent = this.root;

    const camoMat = new PBRMaterial('camoPBR', scene);
    camoMat.albedoColor = new Color3(0.19, 0.26, 0.17);
    camoMat.roughness = 0.82;

    const armorMat = new PBRMaterial('armorPBR', scene);
    armorMat.albedoColor = new Color3(0.11, 0.13, 0.11);
    armorMat.roughness = 0.55;

    const gunMat = new PBRMaterial('gunMetalPBR', scene);
    gunMat.albedoColor = new Color3(0.08, 0.09, 0.1);
    gunMat.roughness = 0.28;
    gunMat.metallic = 0.9;

    // Anında Görünen Yedek Komando Gövdesi (.glb inene kadar boşluk olmaz)
    const torso = MeshBuilder.CreateCylinder('fbTorso', { diameterTop: 0.45, diameterBottom: 0.36, height: 0.95, tessellation: 14 }, scene);
    torso.parent = this.fallbackBody;
    torso.position.y = 1.05;
    torso.material = camoMat;

    const head = MeshBuilder.CreateSphere('fbHead', { diameter: 0.28, segments: 14 }, scene);
    head.parent = this.fallbackBody;
    head.position.y = 1.66;
    head.material = armorMat;

    // MPT-76 Tüfek
    this.weaponRoot = new TransformNode('mpt76Root', scene);
    this.weaponRoot.parent = this.root;
    this.weaponRoot.position.set(0.24, 1.22, 0.34);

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

    this.loadRiggedModel(onLoaded);
  }

  private async loadRiggedModel(onLoaded?: (meshes: AbstractMesh[]) => void): Promise<void> {
    try {
      const res = await SceneLoader.ImportMeshAsync('', RIGGED_CHAR_BASE, 'CesiumMan.glb', this.scene);
      const glbRoot = res.meshes.at(0);
      if (!glbRoot) return;

      // Gerçek iskeletli 3D karakter indi -> yedek gövdeyi gizle
      this.fallbackBody.getChildMeshes().forEach((m) => (m.isVisible = false));
      glbRoot.parent = this.root;
      glbRoot.scaling = new Vector3(1.12, 1.12, 1.12);
      glbRoot.rotationQuaternion = null;
      glbRoot.rotation.y = Math.PI;

      this.riggedMeshes = res.meshes;
      this.animGroups = res.animationGroups;
      this.hasRigged = true;
      this.riggedMeshes.forEach((m) => (m.isPickable = false));
      onLoaded?.(this.riggedMeshes);
    } catch {
      // Ağ hatası olursa yedek gövde görünmeye devam eder
    }
  }

  public setPerspective(mode: 'FPS' | 'TPS', camera: UniversalCamera): void {
    const isTps = mode === 'TPS';
    if (this.hasRigged) {
      this.riggedMeshes.forEach((m) => (m.isVisible = isTps));
    } else {
      this.fallbackBody.getChildMeshes().forEach((m) => (m.isVisible = isTps));
    }

    if (isTps) {
      this.weaponRoot.parent = this.root;
      this.weaponRoot.position.set(0.24, 1.22, 0.34);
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

    const anim = this.animGroups.at(0);
    if (anim) {
      if (speed > 0.25) {
        if (!anim.isPlaying) anim.start(true, speed > 7.5 ? 1.5 : 1.0);
      } else if (anim.isPlaying) {
        anim.stop();
      }
    }

    if (this.weaponRoot.parent !== this.root) {
      const tx = isAiming ? 0.0 : 0.22;
      const ty = isAiming ? -0.135 : -0.2;
      this.weaponRoot.position.x += (tx - this.weaponRoot.position.x) * Math.min(1, dt * 14);
      this.weaponRoot.position.y += (ty - this.weaponRoot.position.y) * Math.min(1, dt * 14);
      this.weaponRoot.position.z = 0.52 - this.recoilKick;
    }
  }
}
