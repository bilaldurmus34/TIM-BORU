import {
  AbstractMesh,
  Color3,
  Mesh,
  MeshBuilder,
  Scene,
  SceneLoader,
  StandardMaterial,
  TransformNode,
  UniversalCamera,
  Vector3
} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { RealisticWeapons3D } from './RealisticWeapons3D';

export class SoldierModel {
  public readonly root: TransformNode;
  private readonly fallbackBody: Mesh;
  private glbMeshes: AbstractMesh[] = [];
  private isGlbLoaded = false;

  public readonly weapons3D: RealisticWeapons3D;
  private readonly weaponRoot: TransformNode;
  private readonly muzzleFlash: Mesh;
  private walkPhase = 0;
  private recoilKick = 0;

  constructor(private readonly scene: Scene, parentAnchor: TransformNode, onLoaded?: (meshes: AbstractMesh[]) => void) {
    this.root = new TransformNode('soldierRoot', scene);
    this.root.parent = parentAnchor;

    this.fallbackBody = MeshBuilder.CreateCylinder('fallbackSoldier', { diameter: 0.45, height: 1.75 }, scene);
    this.fallbackBody.parent = this.root;
    this.fallbackBody.position.y = 0.88;
    this.fallbackBody.isPickable = false;

    this.weapons3D = new RealisticWeapons3D(scene);
    this.weaponRoot = this.weapons3D.root;
    this.weaponRoot.parent = this.root;
    this.weaponRoot.position.set(0.16, 1.32, 0.24);

    this.muzzleFlash = MeshBuilder.CreateSphere('muzzleFlash', { diameter: 0.2 }, scene);
    this.muzzleFlash.parent = this.weaponRoot;
    this.muzzleFlash.position.set(0, 0.02, 0.72);
    const fMat = new StandardMaterial('flashMat', scene);
    fMat.emissiveColor = new Color3(1, 0.72, 0.15);
    this.muzzleFlash.material = fMat;
    this.muzzleFlash.isVisible = false;

    this.autoDetectSoldierGlb(onLoaded);
  }

  private async autoDetectSoldierGlb(onLoaded?: (meshes: AbstractMesh[]) => void): Promise<void> {
    try {
      const resp = await fetch('./models/manifest.json');
      if (!resp.ok) return;
      const files: string[] = await resp.json();

      for (const fileName of files) {
        const res = await SceneLoader.ImportMeshAsync('', './models/', fileName, this.scene);
        const root = res.meshes.at(0);
        if (!root) continue;

        root.computeWorldMatrix(true);
        const b = root.getHierarchyBoundingVectors(true);
        const w = Math.max(0.01, b.max.x - b.min.x);
        const h = Math.max(0.01, b.max.y - b.min.y);
        const d = Math.max(0.01, b.max.z - b.min.z);

        // İnsan vücut oranı: yükseklik, genişlik ve derinliğin en az 1.9 katı
        if (h > w * 1.9 && h > d * 1.9) {
          this.fallbackBody.dispose();
          root.parent = this.root;
          root.position = Vector3.Zero();
          root.rotationQuaternion = null;
          root.rotation.y = 0;

          const scaleFactor = 1.8 / h;
          root.scaling = new Vector3(scaleFactor, scaleFactor, scaleFactor);

          this.glbMeshes = res.meshes;
          this.isGlbLoaded = true;
          this.glbMeshes.forEach((m) => (m.isPickable = false));
          onLoaded?.(this.glbMeshes);
          return;
        } else {
          // İnsan değilse bu geçici yüklemeyi temizle
          res.meshes.forEach((m) => m.dispose());
        }
      }
    } catch (err) {
      console.warn('Otomatik asker tespiti uyarısı:', err);
    }
  }

  public setPerspective(mode: 'FPS' | 'TPS', camera: UniversalCamera): void {
    const isTps = mode === 'TPS';
    if (this.isGlbLoaded) {
      this.glbMeshes.forEach((m) => (m.isVisible = isTps));
    } else if (!this.fallbackBody.isDisposed()) {
      this.fallbackBody.isVisible = isTps;
    }

    if (isTps) {
      this.weaponRoot.parent = this.root;
      this.weaponRoot.position.set(0.16, 1.32, 0.24);
      this.weaponRoot.rotation.set(0, 0, 0);
    } else {
      this.weaponRoot.parent = camera;
      this.weaponRoot.position.set(0.22, -0.22, 0.55);
      this.weaponRoot.rotation.set(0, 0, 0);
    }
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

    if (speed > 0.2) {
      this.walkPhase += dt * speed * 2.0;
      this.root.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.05;
    } else {
      this.root.position.y = 0;
    }

    if (this.weaponRoot.parent !== this.root) {
      const tx = isAiming ? 0.0 : 0.22;
      const ty = isAiming ? -0.14 : -0.22;
      this.weaponRoot.position.x += (tx - this.weaponRoot.position.x) * Math.min(1, dt * 14);
      this.weaponRoot.position.y += (ty - this.weaponRoot.position.y) * Math.min(1, dt * 14);
      this.weaponRoot.position.z = 0.55 - this.recoilKick;
    }
  }
}
