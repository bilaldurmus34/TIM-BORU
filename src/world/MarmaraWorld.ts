import {
  BoundingBox,
  Color3,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
  Vector3,
  VertexBuffer
} from '@babylonjs/core';

export interface RegionInfo {
  city: string;
  district: string;
  x: number;
  z: number;
  isMilitary?: boolean;
}

export const MARMARA_REGIONS: RegionInfo[] = [
  { city: 'İstanbul', district: 'Sultanahmet', x: -1800, z: -200 },
  { city: 'İstanbul', district: 'Taksim - Beşiktaş', x: -1750, z: 150 },
  { city: 'İstanbul', district: 'Maslak', x: -1720, z: 450 },
  { city: 'İstanbul', district: 'Kadıköy', x: -1600, z: -180 },
  { city: 'İstanbul', district: 'Üsküdar', x: -1620, z: 80 },
  { city: 'Kocaeli', district: 'Gebze - Darıca', x: -1050, z: -280 },
  { city: 'Kocaeli', district: 'Körfez - İzmit', x: -550, z: -220 },
  { city: 'Kocaeli', district: 'Gölcük', x: -600, z: -420 },
  { city: 'Kocaeli', district: 'Kartepe', x: -350, z: -460, isMilitary: true },
  { city: 'Sakarya', district: 'Sapanca', x: -150, z: -360 },
  { city: 'Sakarya', district: 'Adapazarı - Serdivan', x: 150, z: -180 },
  { city: 'Sakarya', district: 'Akyazı', x: 420, z: -380 },
  { city: 'Sakarya', district: 'Karasu', x: 350, z: 650 },
  { city: 'Düzce', district: 'Gümüşova - Gölyaka', x: 850, z: -250 },
  { city: 'Düzce', district: 'Düzce Merkez', x: 1150, z: -180, isMilitary: true },
  { city: 'Düzce', district: 'Kaynaşlı', x: 1450, z: -260 },
  { city: 'Akçakoca', district: 'Akçakoca Sahil - Liman', x: 1200, z: 680 }
];

export class MarmaraWorld {
  private readonly chunks = new Map<string, Mesh>();
  private readonly chunkSize = 240;
  private readonly terrainMat: StandardMaterial;
  public readonly buildingBounds: BoundingBox[] = [];

  constructor(private readonly scene: Scene) {
    this.terrainMat = new StandardMaterial('marmaraTerrainMat', this.scene);
    this.terrainMat.diffuseColor = new Color3(0.25, 0.35, 0.22);
    this.terrainMat.specularColor = new Color3(0.04, 0.04, 0.04);

    this.createWaterBodies();
    this.buildCitiesAndForests();
  }

  // Gerçek Türkiye coğrafyasına göre yükseklik hesaplama
  public getHeightAt(x: number, z: number): number {
    // Kuzey: Karadeniz kıyısı (z > 620)
    if (z > 620) return -3.5;
    // İstanbul Boğazı
    if (x > -1690 && x < -1645 && z > -350 && z < 620) return -4.0;
    // İzmit Körfezi
    if (x > -1150 && x < -560 && z > -385 && z < -290) return -4.0;
    // Sapanca Gölü
    if (Math.hypot(x + 150, z + 360) < 90) return -2.5;

    // Kartepe ve güney dağ yükseltileri
    const kartepeDist = Math.hypot(x + 350, z + 480);
    const mountain = Math.max(0, 75 - kartepeDist * 0.24);
    const naturalHills = (Math.sin(x * 0.0045) + Math.cos(z * 0.0045)) * 6;
    return Math.max(0.2, naturalHills + mountain);
  }

  private createWaterBodies(): void {
    const sea = MeshBuilder.CreateGround(
      'marmaraBlackSea',
      { width: 5200, height: 3200, subdivisions: 2 },
      this.scene
    );
    sea.position.y = -0.6;
    const waterMat = new StandardMaterial('waterMat', this.scene);
    waterMat.diffuseColor = new Color3(0.06, 0.28, 0.42);
    waterMat.specularColor = new Color3(0.3, 0.4, 0.5);
    sea.material = waterMat;
  }

  public updateChunks(playerPos: Vector3, viewRadius = 600): void {
    const cx = Math.floor(playerPos.x / this.chunkSize);
    const cz = Math.floor(playerPos.z / this.chunkSize);
    const range = Math.ceil(viewRadius / this.chunkSize);
    const activeKeys = new Set<string>();

    for (let dx = -range; dx <= range; dx++) {
      for (let dz = -range; dz <= range; dz++) {
        const gx = cx + dx;
        const gz = cz + dz;
        const key = `${gx}_${gz}`;
        activeKeys.add(key);

        if (!this.chunks.has(key)) {
          this.createChunk(gx, gz, key);
        }
      }
    }

    // Uzak chunk'ları bellekten temizle
    for (const [key, mesh] of this.chunks.entries()) {
      if (!activeKeys.has(key)) {
        mesh.dispose();
        this.chunks.delete(key);
      }
    }
  }

  private createChunk(gx: number, gz: number, key: string): void {
    const wx0 = gx * this.chunkSize;
    const wz0 = gz * this.chunkSize;
    const chunk = MeshBuilder.CreateGround(
      `chunk_${key}`,
      { width: this.chunkSize, height: this.chunkSize, subdivisions: 16, updatable: true },
      this.scene
    );
    chunk.position.set(wx0, 0, wz0);

    const positions = chunk.getVerticesData(VertexBuffer.PositionKind);
    if (positions) {
      for (let i = 0; i < positions.length; i += 3) {
        const wx = wx0 + positions[i];
        const wz = wz0 + positions[i + 2];
        positions[i + 1] = this.getHeightAt(wx, wz);
      }
      chunk.updateVerticesData(VertexBuffer.PositionKind, positions);
      chunk.createNormals(true);
    }

    chunk.material = this.terrainMat;
    this.chunks.set(key, chunk);
  }

  private buildCitiesAndForests(): void {
    const cityMat = new StandardMaterial('cityBuildingMat', this.scene);
    cityMat.diffuseColor = new Color3(0.68, 0.65, 0.6);

    const milMat = new StandardMaterial('milBuildingMat', this.scene);
    milMat.diffuseColor = new Color3(0.28, 0.33, 0.2);

    // Bölgesel mimariye uygun binalar
    MARMARA_REGIONS.forEach((reg, rIdx) => {
      const count = reg.city === 'İstanbul' ? 12 : 7;
      for (let i = 0; i < count; i++) {
        const bx = reg.x + ((i % 4) - 1.5) * 26;
        const bz = reg.z + (Math.floor(i / 4) - 1) * 26;
        const by = this.getHeightAt(bx, bz);
        if (by < 0) continue;

        const h = reg.city === 'İstanbul' ? 14 + (i % 3) * 6 : 6 + (i % 2) * 3.5;
        const bMesh = MeshBuilder.CreateBox(
          `bld_${rIdx}_${i}`,
          { width: 12, height: h, depth: 12 },
          this.scene
        );
        bMesh.position.set(bx, by + h / 2, bz);
        bMesh.material = reg.isMilitary ? milMat : cityMat;
        bMesh.computeWorldMatrix(true);
        this.buildingBounds.push(bMesh.getBoundingInfo().boundingBox);
      }
    });

    // Kartepe - Düzce ormanları (Instanced Mesh ile yüksek FPS)
    const baseTree = MeshBuilder.CreateCylinder(
      'baseTree',
      { diameterTop: 0.4, diameterBottom: 4.5, height: 8, tessellation: 6 },
      this.scene
    );
    const treeMat = new StandardMaterial('treeMat', this.scene);
    treeMat.diffuseColor = new Color3(0.12, 0.26, 0.13);
    baseTree.material = treeMat;
    baseTree.isVisible = false;

    for (let i = 0; i < 600; i++) {
      const tx = -450 + ((i * 73) % 1950);
      const tz = -550 + ((i * 137) % 1050);
      const ty = this.getHeightAt(tx, tz);
      if (ty < 0.3) continue;

      const inst = baseTree.createInstance(`tree_${i}`);
      inst.position.set(tx, ty + 4, tz);
    }
  }

  public getNearestRegion(pos: Vector3): RegionInfo {
    let best = MARMARA_REGIONS[0];
    let minDist = Infinity;
    for (const r of MARMARA_REGIONS) {
      const d = Math.hypot(r.x - pos.x, r.z - pos.z);
      if (d < minDist) {
        minDist = d;
        best = r;
      }
    }
    return best;
  }
}
