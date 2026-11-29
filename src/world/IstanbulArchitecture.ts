import { Color3, MeshBuilder, PBRMaterial, Scene } from '@babylonjs/core';
import { MarmaraWorld } from './MarmaraWorld';

export class IstanbulArchitecture {
  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.buildEnterableSultanahmetMosque();
    this.buildMaslakSkyscrapers();
  }

  private buildEnterableSultanahmetMosque(): void {
    const stoneMat = new PBRMaterial('mosqueStonePBR', this.scene);
    stoneMat.albedoColor = new Color3(0.88, 0.84, 0.77);
    stoneMat.roughness = 0.7;

    const domeMat = new PBRMaterial('mosqueDomePBR', this.scene);
    domeMat.albedoColor = new Color3(0.28, 0.34, 0.42);
    domeMat.metallic = 0.6;
    domeMat.roughness = 0.32;

    const mx = -1825;
    const mz = -165;
    const my = this.world.getHeightAt(mx, mz);

    // İçine girilebilir 4 duvar (Güney girişi 5m genişliğinde açık!)
    const backWall = MeshBuilder.CreateBox('mosqueWallN', { width: 24, height: 11, depth: 0.7 }, this.scene);
    backWall.position.set(mx, my + 5.5, mz + 12);
    backWall.material = stoneMat;

    const leftWall = MeshBuilder.CreateBox('mosqueWallW', { width: 0.7, height: 11, depth: 24 }, this.scene);
    leftWall.position.set(mx - 12, my + 5.5, mz);
    leftWall.material = stoneMat;

    const rightWall = MeshBuilder.CreateBox('mosqueWallE', { width: 0.7, height: 11, depth: 24 }, this.scene);
    rightWall.position.set(mx + 12, my + 5.5, mz);
    rightWall.material = stoneMat;

    const frontLeft = MeshBuilder.CreateBox('mosqueWallSL', { width: 9.2, height: 11, depth: 0.7 }, this.scene);
    frontLeft.position.set(mx - 7.4, my + 5.5, mz - 12);
    frontLeft.material = stoneMat;

    const frontRight = MeshBuilder.CreateBox('mosqueWallSR', { width: 9.2, height: 11, depth: 0.7 }, this.scene);
    frontRight.position.set(mx + 7.4, my + 5.5, mz - 12);
    frontRight.material = stoneMat;

    // Ana Kubbe & Yarım Kubbeler
    const mainDome = MeshBuilder.CreateSphere('mosqueDome', { diameter: 22, slice: 0.5, segments: 18 }, this.scene);
    mainDome.position.set(mx, my + 11, mz);
    mainDome.material = domeMat;

    // 4 Minare
    const offsets = [
      [-13.5, -13.5],
      [13.5, -13.5],
      [-13.5, 13.5],
      [13.5, 13.5]
    ];
    offsets.forEach(([ox, oz], i) => {
      const minaret = MeshBuilder.CreateCylinder(`minaret_${i}`, { diameter: 1.4, height: 30, tessellation: 14 }, this.scene);
      minaret.position.set(mx + ox, my + 15, mz + oz);
      minaret.material = stoneMat;

      const cone = MeshBuilder.CreateCylinder(`minCone_${i}`, { diameterTop: 0.1, diameterBottom: 1.5, height: 4.5, tessellation: 14 }, this.scene);
      cone.position.set(mx + ox, my + 32.2, mz + oz);
      cone.material = domeMat;
    });
  }

  private buildMaslakSkyscrapers(): void {
    const glassTowerMat = new PBRMaterial('glassTowerPBR', this.scene);
    glassTowerMat.albedoColor = new Color3(0.12, 0.28, 0.46);
    glassTowerMat.metallic = 0.9;
    glassTowerMat.roughness = 0.15;

    const coords = [
      [-1740, 490, 46],
      [-1705, 515, 58],
      [-1765, 520, 40],
      [-1745, 195, 38] // Taksim - Levent hattı kulesi
    ];
    coords.forEach(([tx, tz, h], idx) => {
      const ty = this.world.getHeightAt(tx, tz);
      const tower = MeshBuilder.CreateBox(`skyscraper_${idx}`, { width: 15, height: h, depth: 15 }, this.scene);
      tower.position.set(tx, ty + h / 2, tz);
      tower.material = glassTowerMat;
    });
  }
}
