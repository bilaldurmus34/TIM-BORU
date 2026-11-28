import {
  Color3,
  Mesh,
  MeshBuilder,
  PBRMaterial,
  Scene,
  StandardMaterial,
  Vector3
} from '@babylonjs/core';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export interface ExplosiveBarrel {
  id: string;
  mesh: Mesh;
  position: Vector3;
}

export class LandmarksAndProps {
  public barrels: ExplosiveBarrel[] = [];

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.buildIstanbulLandmarks();
    this.buildTacticalProps();
  }

  private buildIstanbulLandmarks(): void {
    const stoneMat = new PBRMaterial('stoneLandmarkPBR', this.scene);
    stoneMat.albedoColor = new Color3(0.82, 0.78, 0.71);
    stoneMat.roughness = 0.78;

    const spireMat = new PBRMaterial('spirePBR', this.scene);
    spireMat.albedoColor = new Color3(0.24, 0.27, 0.31);
    spireMat.roughness = 0.5;

    // 1. Kız Kulesi (Üsküdar açıkları: x=-1660, z=45)
    const island = MeshBuilder.CreateCylinder('maidensIsland', { diameter: 16, height: 2.2, tessellation: 14 }, this.scene);
    island.position.set(-1660, 0.2, 45);
    island.material = stoneMat;

    const towerBody = MeshBuilder.CreateCylinder('maidensTower', { diameter: 6, height: 14, tessellation: 12 }, this.scene);
    towerBody.position.set(-1660, 8, 45);
    towerBody.material = stoneMat;

    const towerTop = MeshBuilder.CreateCylinder('maidensSpire', { diameterTop: 0.4, diameterBottom: 6.5, height: 5, tessellation: 12 }, this.scene);
    towerTop.position.set(-1660, 17.5, 45);
    towerTop.material = spireMat;

    // 2. Galata Kulesi (Taksim - Beşiktaş hattı: x=-1745, z=125)
    const gy = this.world.getHeightAt(-1745, 125);
    const galata = MeshBuilder.CreateCylinder('galataBody', { diameter: 8.5, height: 28, tessellation: 16 }, this.scene);
    galata.position.set(-1745, gy + 14, 125);
    galata.material = stoneMat;

    const galataRoof = MeshBuilder.CreateCylinder('galataRoof', { diameterTop: 0.5, diameterBottom: 9.2, height: 7.5, tessellation: 16 }, this.scene);
    galataRoof.position.set(-1745, gy + 31.5, 125);
    galataRoof.material = spireMat;
  }

  private buildTacticalProps(): void {
    const sandbagMat = new PBRMaterial('sandbagPBR', this.scene);
    sandbagMat.albedoColor = new Color3(0.64, 0.56, 0.42);
    sandbagMat.roughness = 0.9;

    const barrelMat = new StandardMaterial('barrelRedMat', this.scene);
    barrelMat.diffuseColor = new Color3(0.82, 0.14, 0.14);

    MARMARA_REGIONS.forEach((reg, idx) => {
      // Kum torbası mevzileri
      const sx = reg.x - 10;
      const sz = reg.z + 10;
      const sy = Math.max(0.2, this.world.getHeightAt(sx, sz));
      const bunker = MeshBuilder.CreateBox(`sandbag_${idx}`, { width: 3.4, height: 1.15, depth: 0.8 }, this.scene);
      bunker.position.set(sx, sy + 0.58, sz);
      bunker.material = sandbagMat;

      // Patlayıcı kırmızı yakıt varili
      const bx = reg.x + 11;
      const bz = reg.z - 10;
      const by = Math.max(0.2, this.world.getHeightAt(bx, bz));
      const id = `expBarrel_${idx}`;
      const barrel = MeshBuilder.CreateCylinder(id, { diameter: 0.85, height: 1.25, tessellation: 12 }, this.scene);
      barrel.position.set(bx, by + 0.62, bz);
      barrel.material = barrelMat;
      barrel.isPickable = true;

      this.barrels.push({ id, mesh: barrel, position: barrel.position.clone() });
    });
  }

  public detonateBarrel(meshName: string): Vector3 | null {
    const idx = this.barrels.findIndex((b) => b.id === meshName);
    if (idx < 0) return null;
    const target = this.barrels.at(idx)!;
    const pos = target.position.clone();
    target.mesh.dispose();
    this.barrels.splice(idx, 1);
    return pos;
  }
}
