import {
  Color3,
  MeshBuilder,
  PBRMaterial,
  Scene,
  StandardMaterial
} from '@babylonjs/core';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export class CityDetailsAndProps {
  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.buildStreetLampsAndBollards();
    this.buildMilitaryCheckpoints();
  }

  private buildStreetLampsAndBollards(): void {
    const poleMat = new PBRMaterial('lampPolePBR', this.scene);
    poleMat.albedoColor = new Color3(0.16, 0.18, 0.21);
    poleMat.roughness = 0.45;
    poleMat.metallic = 0.75;

    const bulbMat = new StandardMaterial('lampBulbMat', this.scene);
    bulbMat.emissiveColor = new Color3(1.0, 0.88, 0.62);

    const basePole = MeshBuilder.CreateCylinder('basePole', { diameter: 0.16, height: 5.4, tessellation: 8 }, this.scene);
    basePole.material = poleMat;
    basePole.isVisible = false;

    const baseBulb = MeshBuilder.CreateSphere('baseBulb', { diameter: 0.36, segments: 8 }, this.scene);
    baseBulb.material = bulbMat;
    baseBulb.isVisible = false;

    let idx = 0;
    for (const reg of MARMARA_REGIONS) {
      for (let i = -1; i <= 1; i++) {
        const lx = reg.x + i * 24 - 14;
        const lz = reg.z - 16;
        const ly = this.world.getHeightAt(lx, lz);
        if (ly < 0.2) continue;

        const pole = basePole.createInstance(`pole_${idx}`);
        pole.position.set(lx, ly + 2.7, lz);
        pole.isPickable = false;

        const bulb = baseBulb.createInstance(`bulb_${idx}`);
        bulb.position.set(lx, ly + 5.45, lz);
        bulb.isPickable = false;
        idx++;
      }
    }
  }

  private buildMilitaryCheckpoints(): void {
    const barrierMat = new PBRMaterial('barrierPBR', this.scene);
    barrierMat.albedoColor = new Color3(0.55, 0.54, 0.5);
    barrierMat.roughness = 0.88;

    const stripeMat = new StandardMaterial('stripeMat', this.scene);
    stripeMat.diffuseColor = new Color3(0.88, 0.45, 0.08);

    MARMARA_REGIONS.filter((r) => r.isMilitary).forEach((reg, idx) => {
      const y = Math.max(0.2, this.world.getHeightAt(reg.x, reg.z));

      // Beton Jersey Bariyerleri
      const b1 = MeshBuilder.CreateBox(`jBar1_${idx}`, { width: 4.5, height: 1.1, depth: 0.7 }, this.scene);
      b1.position.set(reg.x - 6, y + 0.55, reg.z - 18);
      b1.material = barrierMat;

      const b2 = MeshBuilder.CreateBox(`jBar2_${idx}`, { width: 4.5, height: 1.1, depth: 0.7 }, this.scene);
      b2.position.set(reg.x + 6, y + 0.55, reg.z - 18);
      b2.material = barrierMat;

      // Nizamiye Geçiş Kolu
      const gate = MeshBuilder.CreateBox(`gateArm_${idx}`, { width: 7.5, height: 0.18, depth: 0.18 }, this.scene);
      gate.position.set(reg.x, y + 1.25, reg.z - 18);
      gate.material = stripeMat;
    });
  }
}
