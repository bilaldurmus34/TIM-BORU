import { Color3, MeshBuilder, PBRMaterial, Scene } from '@babylonjs/core';
import { MarmaraWorld } from './MarmaraWorld';

export class IstanbulArchitecture {
  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.buildSultanahmetMosque();
    this.buildMaslakSkyscrapers();
  }

  private buildSultanahmetMosque(): void {
    const stoneMat = new PBRMaterial('mosqueStonePBR', this.scene);
    stoneMat.albedoColor = new Color3(0.86, 0.82, 0.75);
    stoneMat.roughness = 0.72;

    const domeMat = new PBRMaterial('mosqueDomePBR', this.scene);
    domeMat.albedoColor = new Color3(0.32, 0.36, 0.42);
    domeMat.metallic = 0.55;
    domeMat.roughness = 0.35;

    const mx = -1825;
    const mz = -165;
    const my = this.world.getHeightAt(mx, mz);

    const base = MeshBuilder.CreateBox('mosqueBase', { width: 24, height: 11, depth: 24 }, this.scene);
    base.position.set(mx, my + 5.5, mz);
    base.material = stoneMat;

    const mainDome = MeshBuilder.CreateSphere('mosqueDome', { diameter: 20, slice: 0.5, segments: 16 }, this.scene);
    mainDome.position.set(mx, my + 11, mz);
    mainDome.material = domeMat;

    const offsets = [
      [-13, -13],
      [13, -13],
      [-13, 13],
      [13, 13]
    ];
    offsets.forEach(([ox, oz], i) => {
      const minaret = MeshBuilder.CreateCylinder(`minaret_${i}`, { diameter: 1.4, height: 28, tessellation: 12 }, this.scene);
      minaret.position.set(mx + ox, my + 14, mz + oz);
      minaret.material = stoneMat;

      const cone = MeshBuilder.CreateCylinder(`minCone_${i}`, { diameterTop: 0.1, diameterBottom: 1.5, height: 4.5, tessellation: 12 }, this.scene);
      cone.position.set(mx + ox, my + 30.2, mz + oz);
      cone.material = domeMat;
    });
  }

  private buildMaslakSkyscrapers(): void {
    const glassTowerMat = new PBRMaterial('glassTowerPBR', this.scene);
    glassTowerMat.albedoColor = new Color3(0.14, 0.28, 0.42);
    glassTowerMat.metallic = 0.88;
    glassTowerMat.roughness = 0.18;

    const coords = [
      [-1735, 495, 36],
      [-1705, 515, 44],
      [-1755, 520, 32]
    ];
    coords.forEach(([tx, tz, h], idx) => {
      const ty = this.world.getHeightAt(tx, tz);
      const tower = MeshBuilder.CreateBox(`skyscraper_${idx}`, { width: 14, height: h, depth: 14 }, this.scene);
      tower.position.set(tx, ty + h / 2, tz);
      tower.material = glassTowerMat;
    });
  }
}
