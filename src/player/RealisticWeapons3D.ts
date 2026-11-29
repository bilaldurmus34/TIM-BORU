import { Scene, SceneLoader, TransformNode, Vector3 } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

export class RealisticWeapons3D {
  public readonly root: TransformNode;
  private rifleRoot: TransformNode | null = null;

  constructor(private readonly scene: Scene) {
    this.root = new TransformNode('detailedWeaponHolder', scene);
    this.loadRealRifleGlb();
  }

  private async loadRealRifleGlb(): Promise<void> {
    try {
      const baseUrl = `${import.meta.env.BASE_URL}models/`;
      const res = await SceneLoader.ImportMeshAsync(
        '',
        baseUrl,
        'Assault Rifle by Zsky - vdTTlnlWO0.glb',
        this.scene
      );
      const model = res.meshes.at(0);
      if (!model) return;

      model.parent = this.root;
      model.position = Vector3.Zero();
      model.rotationQuaternion = null;

      model.computeWorldMatrix(true);
      const b = model.getHierarchyBoundingVectors(true);
      const maxLen = Math.max(0.1, b.max.x - b.min.x, b.max.z - b.min.z);
      const s = 0.78 / maxLen;
      model.scaling = new Vector3(s, s, s);

      res.meshes.forEach((m) => (m.isPickable = false));
      this.rifleRoot = model;
    } catch (err) {
      console.warn('Silah GLB yükleme uyarısı:', err);
    }
  }

  public setActiveWeapon(idx: number): void {
    if (!this.rifleRoot) return;
    // Silah slotuna göre namlu uzunluğu ve dürbün ölçeği ayarı
    const scaleBoost = idx === 2 ? 1.25 : idx === 1 ? 0.85 : 1.0;
    this.rifleRoot.scaling.z = Math.abs(this.rifleRoot.scaling.x) * scaleBoost;
  }
}
