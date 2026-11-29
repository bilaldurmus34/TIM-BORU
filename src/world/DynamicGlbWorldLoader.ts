import { Mesh, Scene, SceneLoader } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export class DynamicGlbWorldLoader {
  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.loadAllModelsFromManifest();
  }

  private async loadAllModelsFromManifest(): Promise<void> {
    try {
      const resp = await fetch('./models/manifest.json');
      if (!resp.ok) return;
      const files: string[] = await resp.json();
      const glbFiles = files.filter((f) => f.toLowerCase().endsWith('.glb'));
      if (glbFiles.length === 0) return;

      for (let idx = 0; idx < glbFiles.length; idx++) {
        const fileName = glbFiles.at(idx)!;
        await this.spawnModelSmartly(fileName, idx);
      }
    } catch (err) {
      console.warn('GLB manifest yükleme uyarısı:', err);
    }
  }

  private async spawnModelSmartly(fileName: string, idx: number): Promise<void> {
    try {
      const res = await SceneLoader.ImportMeshAsync('', './models/', fileName, this.scene);
      const root = res.meshes.at(0);
      if (!root) return;

      root.computeWorldMatrix(true);
      const b = root.getHierarchyBoundingVectors(true);
      const width = Math.max(0.1, b.max.x - b.min.x);
      const height = Math.max(0.1, b.max.y - b.min.y);
      const depth = Math.max(0.1, b.max.z - b.min.z);

      // İnsan figürü oranındaysa şehre bina gibi dizme (SoldierModel zaten kullanıyor)
      if (height > width * 1.9 && height > depth * 1.9) {
        res.meshes.forEach((m) => m.dispose());
        return;
      }

      const templateMeshes = res.meshes.filter((m): m is Mesh => m instanceof Mesh && m.getTotalVertices() > 0);
      templateMeshes.forEach((m) => {
        m.isPickable = false;
        m.isVisible = false;
      });
      root.setEnabled(false);

      const isVehicleLike = Math.max(width, depth) > height * 1.5;
      const targetHeight = isVehicleLike ? 2.1 : 12 + (idx % 3) * 6;
      const scale = targetHeight / height;

      MARMARA_REGIONS.forEach((reg, rIdx) => {
        if (rIdx % 2 !== idx % 2 && rIdx > 4) return;
        const px = reg.x + ((idx % 4) - 1.5) * 34;
        const pz = reg.z + (Math.floor(idx / 4) - 1.5) * 34;
        const py = this.world.getHeightAt(px, pz);

        const nearBridge1 = Math.abs(pz - 115) < 48 && px > -1770 && px < -1550;
        const nearBridge2 = Math.abs(pz - 420) < 48 && px > -1770 && px < -1550;
        if (py < 0.25 || nearBridge1 || nearBridge2) return;

        templateMeshes.forEach((tm, mIdx) => {
          const inst = tm.createInstance(`glbObj_${idx}_${rIdx}_${mIdx}`);
          inst.position.set(px, py, pz);
          inst.scaling.set(scale, scale, scale);
          inst.rotation.y = ((idx + rIdx) * Math.PI) / 2;
          inst.isPickable = false;
        });
      });
    } catch (err) {
      console.warn(`Model atlandı (${fileName}):`, err);
    }
  }
}
