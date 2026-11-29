import { Color3, MeshBuilder, PBRMaterial, Scene, StandardMaterial } from '@babylonjs/core';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export class EnvironmentPropsAndTerrainDetail {
  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.buildRocksAndStreetLights();
  }

  private buildRocksAndStreetLights(): void {
    const rockMat = new PBRMaterial('cliffRockPBR', this.scene);
    rockMat.albedoColor = new Color3(0.38, 0.37, 0.35);
    rockMat.roughness = 0.92;

    const baseRock = MeshBuilder.CreatePolyhedron('baseCliffRock', { type: 1, size: 2.2 }, this.scene);
    baseRock.material = rockMat;
    baseRock.isVisible = false;

    for (let i = 0; i < 180; i++) {
      const rx = -1850 + ((i * 113) % 3300);
      const rz = -520 + ((i * 167) % 1050);
      const ry = this.world.getHeightAt(rx, rz);
      if (ry < 0.4) continue;

      const inst = baseRock.createInstance(`cliff_${i}`);
      inst.position.set(rx, ry + 0.6, rz);
      inst.scaling.set(1.2 + (i % 3) * 0.5, 0.7 + (i % 2) * 0.4, 1.1);
      inst.rotation.y = (i * 0.9) % Math.PI;
      inst.isPickable = false;
    }

    // Şehir meydanlarına sokak lambaları
    const poleMat = new PBRMaterial('streetPolePBR', this.scene);
    poleMat.albedoColor = new Color3(0.18, 0.2, 0.22);
    poleMat.metallic = 0.85;

    const bulbMat = new StandardMaterial('streetBulbMat', this.scene);
    bulbMat.emissiveColor = new Color3(1.0, 0.88, 0.62);

    MARMARA_REGIONS.slice(0, 7).forEach((reg, idx) => {
      for (let k = 0; k < 4; k++) {
        const lx = reg.x + (k - 1.5) * 18;
        const lz = reg.z + 14;
        const ly = this.world.getHeightAt(lx, lz);
        if (ly < 0.2) continue;

        const pole = MeshBuilder.CreateCylinder(`sPole_${idx}_${k}`, { diameter: 0.22, height: 6.5, tessellation: 8 }, this.scene);
        pole.position.set(lx, ly + 3.25, lz);
        pole.material = poleMat;
        pole.isPickable = false;

        const bulb = MeshBuilder.CreateSphere(`sBulb_${idx}_${k}`, { diameter: 0.55, segments: 6 }, this.scene);
        bulb.position.set(lx, ly + 6.5, lz);
        bulb.material = bulbMat;
        bulb.isPickable = false;
      }
    });
  }
}
