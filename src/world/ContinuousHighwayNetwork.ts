import { Color3, DynamicTexture, MeshBuilder, PBRMaterial, Scene, Vector3 } from '@babylonjs/core';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export class ContinuousHighwayNetwork {
  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.buildContinuousRoads();
  }

  private createHighwayTexture(): DynamicTexture {
    const tex = new DynamicTexture('contHighwayTex', { width: 256, height: 128 }, this.scene, true);
    const ctx = tex.getContext();
    ctx.fillStyle = '#1f2328';
    ctx.fillRect(0, 0, 256, 128);

    // Kenar sarı çizgileri
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 6, 256, 4);
    ctx.fillRect(0, 118, 256, 4);

    // Orta kesikli beyaz şerit
    ctx.fillStyle = '#f8fafc';
    for (let x = 12; x < 240; x += 48) {
      ctx.fillRect(x, 62, 26, 4);
    }
    tex.uScale = 6;
    tex.update();
    return tex;
  }

  private buildContinuousRoads(): void {
    const roadMat = new PBRMaterial('contRoadPBR', this.scene);
    roadMat.albedoTexture = this.createHighwayTexture();
    roadMat.roughness = 0.78;

    const railMat = new PBRMaterial('guardRailPBR', this.scene);
    railMat.albedoColor = new Color3(0.65, 0.68, 0.72);
    railMat.metallic = 0.85;
    railMat.roughness = 0.35;

    // Avrupa Yakası, Anadolu Yakası ve Marmara Otoyolu kesintisiz bağlantıları
    const routes: [number, number][] = [, // Sultanahmet -> Taksim, // Taksim -> Maslak, // Kadıköy -> Üsküdar, // Kadıköy -> Gebze, // Gebze -> İzmit, // İzmit -> Sapanca, // Sapanca -> Adapazarı, // Adapazarı -> Gölyaka
      [13, 14] // Gölyaka -> Düzce
    ];

    routes.forEach(([idxA, idxB], rIdx) => {
      const a = MARMARA_REGIONS.at(idxA)!;
      const b = MARMARA_REGIONS.at(idxB)!;
      const totalDist = Math.hypot(b.x - a.x, b.z - a.z);
      const steps = Math.max(12, Math.ceil(totalDist / 24));
      const segLen = (totalDist / steps) + 1.8;
      const rotY = -Math.atan2(b.z - a.z, b.x - a.x);

      for (let s = 0; s < steps; s++) {
        const t = (s + 0.5) / steps;
        const sx = a.x + (b.x - a.x) * t;
        const sz = a.z + (b.z - a.z) * t;
        const sy = this.world.getHeightAt(sx, sz);
        if (sy < 0.15) continue;

        const road = MeshBuilder.CreateBox(`cRoad_${rIdx}_${s}`, { width: segLen, height: 0.35, depth: 10.5 }, this.scene);
        road.position.set(sx, sy + 0.16, sz);
        road.rotation.y = rotY;
        road.material = roadMat;
        road.isPickable = false;

        if (s % 2 === 0) {
          const rail = MeshBuilder.CreateBox(`cRail_${rIdx}_${s}`, { width: segLen * 0.9, height: 0.55, depth: 0.25 }, this.scene);
          rail.parent = road;
          rail.position.set(0, 0.35, 5.1);
          rail.material = railMat;
          rail.isPickable = false;
        }
      }
    });
  }
}
