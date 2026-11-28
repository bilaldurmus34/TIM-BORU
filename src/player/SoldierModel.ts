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

export class SoldierModel {
  public readonly root: TransformNode;
  private characterMeshes: AbstractMesh[] = [];
  private animGroups: AnimationGroup[] = [];
  private readonly weaponRoot: TransformNode;
  private readonly muzzleFlash: Mesh;
  private recoilKick = 0;

  constructor(private readonly scene: Scene, parentAnchor: TransformNode, onLoaded?: (meshes: AbstractMesh[]) => void) {
    this.root = new TransformNode('soldierRoot', scene);
    this.root.parent = parentAnchor;

    // Gerçekçi Dürbünlü MPT-76 Silah Grubu
    this.weaponRoot = new TransformNode('mpt76Root', scene);
    this.weaponRoot.parent = this.root;
    this.weaponRoot.position.set(0.22, 1.25, 0.35);

    const gunMat = new PBRMaterial('gunMetalPBR', scene);
    gunMat.albedoColor = new Color3(0.08, 0.09, 0.1);
    gunMat.roughness = 0.28;
    gunMat.metallic = 0.9;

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

    this.loadRiggedCharacter(onLoaded);
  }

  private async loadRiggedCharacter(onLoaded?: (meshes: AbstractMesh[]) => void): Promise<void> {
    try {
      // Gerçek kemik iskeletli ve koşu/yürüyüş animasyonlu 3D karakter
      const res = await SceneLoader.ImportMeshAsync(
        '',
        'https://babylonjs.com',
        'HVGirl.glb',
        this.scene
      );
      const charRoot = res.meshes.at(0);
      if (charRoot) {
        charRoot.parent = this.root;
        charRoot.scaling = new Vector3(0.085, 0.085, 0.085);
        charRoot.rotationQuaternion = null;
        charRoot.rotation.y = Math.PI;
      }
      this.characterMeshes = res.meshes;
      this.animGroups = res.animationGroups;
      this.characterMeshes.forEach((m) => (m.isPickable = false));
      onLoaded?.(this.characterMeshes);
    } catch (err) {
      console.warn('3D karakter yüklenemedi:', err);
    }
  }

  public setPerspective(mode: 'FPS' | 'TPS', camera: UniversalCamera): void {
    const isTps = mode === 'TPS';
    this.characterMeshes.forEach((m) => (m.isVisible = isTps));

    if (isTps) {
      this.weaponRoot.parent = this.root;
      this.weaponRoot.position.set(0.24, 1.22, 0.36);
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

    // İskelet Animasyon Kontrolü (Bekleme / Yürüme / Koşma)
    if (this.animGroups.length > 0) {
      const idle = this.animGroups.find((a) => a.name.toLowerCase().includes('idle')) ?? this.animGroups.at(0);
      const walk = this.animGroups.find((a) => a.name.toLowerCase().includes('walk') || a.name.toLowerCase().includes('run')) ?? this.animGroups.at(1);

      if (speed > 0.3 && walk) {
        if (!walk.isPlaying) {
          idle?.stop();
          walk.start(true, speed > 7 ? 1.45 : 1.0);
        }
      } else if (idle && !idle.isPlaying) {
        walk?.stop();
        idle.start(true, 1.0);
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
