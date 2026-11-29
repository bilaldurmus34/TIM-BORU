import { Scene, SceneLoader, TransformNode, Vector3 } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { MarmaraWorld } from './MarmaraWorld';

interface RealCarAgent {
  node: TransformNode;
  dir: number;
  speed: number;
  fixedY?: number;
}

export class RealisticTrafficAndVehicles {
  private readonly cars: RealCarAgent[] = [];

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.spawnRealTraffic();
  }

  private async spawnRealTraffic(): Promise<void> {
    try {
      const res = await SceneLoader.ImportMeshAsync(
        '',
        './models/',
        'Convertible by Poly by Google - dggOiBLYyuR.glb',
        this.scene
      );
      const template = res.meshes.at(0);
      if (!template) return;

      template.computeWorldMatrix(true);
      const b = template.getHierarchyBoundingVectors(true);
      const len = Math.max(0.1, b.max.z - b.min.z, b.max.x - b.min.x);
      const scale = 4.2 / len;

      res.meshes.forEach((m) => (m.isPickable = false));
      template.setEnabled(false);

      // 1. ve 2. Boğaz Köprüsü ile Kadıköy - Üsküdar hattında 10 gerçek 3D araba
      const bridgeZs =;
      bridgeZs.forEach((bz, bIdx) => {
        for (let i = 0; i < 4; i++) {
          const clone = template.clone(`realTrafficCar_${bIdx}_${i}`, null);
          if (!clone) continue;
          clone.setEnabled(true);
          clone.rotationQuaternion = null;
          clone.scaling = new Vector3(scale, scale, scale);

          const dir = i % 2 === 0 ? 1 : -1;
          clone.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
          clone.position.set(-1740 + i * 32, 14.1, bz + (dir === 1 ? -3.0 : 3.0));

          this.cars.push({ node: clone, dir, speed: 16 + i * 2.5, fixedY: 14.1 });
        }
      });
    } catch (err) {
      console.warn('3D trafik yükleme uyarısı:', err);
    }
  }

  public update(dt: number): void {
    for (const c of this.cars) {
      c.node.position.x += c.dir * c.speed * dt;
      if (c.fixedY !== undefined) c.node.position.y = c.fixedY;
      else c.node.position.y = Math.max(0.2, this.world.getHeightAt(c.node.position.x, c.node.position.z));

      if (c.dir === 1 && c.node.position.x > -1550) c.node.position.x = -1780;
      if (c.dir === -1 && c.node.position.x < -1780) c.node.position.x = -1550;
    }
  }
}
