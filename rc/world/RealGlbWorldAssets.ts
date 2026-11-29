import { Mesh, Scene, SceneLoader, Vector3 } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export class RealGlbWorldAssets {
  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.loadRealTrees();
    this.loadRealVehicles();
  }

  private async loadRealTrees(): Promise<void> {
    try {
      const baseUrl = `${import.meta.env.BASE_URL}models/`;
      const res = await SceneLoader.ImportMeshAsync(
        '',
        baseUrl,
        'Tree by Quaternius - t9KbsfYdXz.glb',
        this.scene
      );
      const templateMeshes = res.meshes.filter((m): m is Mesh => m instanceof Mesh && m.getTotalVertices() > 0);
      if (templateMeshes.length === 0) return;

      templateMeshes.forEach((m) => (m.isVisible = false));

      for (let i = 0; i < 260; i++) {
        const tx = -1880 + ((i * 97) % 3350);
        const tz = -520 + ((i * 149) % 1020);
        const ty = this.world.getHeightAt(tx, tz);
        if (ty < 0.3 || ty > 75) continue;

        const scale = 1.6 + (i % 3) * 0.45;
        templateMeshes.forEach((tm, mIdx) => {
          const inst = tm.createInstance(`realTree_${i}_${mIdx}`);
          inst.position.set(tx, ty, tz);
          inst.scaling.set(scale, scale, scale);
          inst.rotation.y = (i * 0.8) % Math.PI;
          inst.isPickable = false;
        });
      }
    } catch (err) {
      console.warn('Ağaç GLB yükleme uyarısı:', err);
    }
  }

  private async loadRealVehicles(): Promise<void> {
    try {
      const baseUrl = `${import.meta.env.BASE_URL}models/`;
      const res = await SceneLoader.ImportMeshAsync(
        '',
        baseUrl,
        'Convertible by Poly by Google - dggOiBLYyuR.glb',
        this.scene
      );
      const carRoot = res.meshes.at(0);
      if (!carRoot) return;

      const reg = MARMARA_REGIONS.at(3)!; // Kadıköy sahil
      const gy = Math.max(0.3, this.world.getHeightAt(reg.x + 18, reg.z + 12));
      carRoot.position.set(reg.x + 18, gy, reg.z + 12);
      carRoot.rotationQuaternion = null;

      carRoot.computeWorldMatrix(true);
      const b = carRoot.getHierarchyBoundingVectors(true);
      const len = Math.max(0.1, b.max.z - b.min.z, b.max.x - b.min.x);
      const s = 4.2 / len;
      carRoot.scaling = new Vector3(s, s, s);
      res.meshes.forEach((m) => (m.isPickable = false));
    } catch (err) {
      console.warn('Araç GLB yükleme uyarısı:', err);
    }
  }
}
