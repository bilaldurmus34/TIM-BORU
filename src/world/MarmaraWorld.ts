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

export interface LootDrop {
  id: string;
  label: string;
  type: 'weapon' | 'ammo' | 'heal' | 'armor';
  amount: number;
  mesh: Mesh;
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
  { city: 'Kocaeli', district: 'Kartepe Üssü', x: -350, z: -460, isMilitary: true },
  { city: 'Sakarya', district: 'Sapanca', x: -150, z: -360 },
  { city: 'Sakarya', district: 'Adapazarı - Serdivan', x: 150, z: -180 },
  { city: 'Sakarya', district: 'Akyazı', x: 420, z: -380 },
  { city: 'Sakarya', district: 'Karasu Sahil', x: 350, z: 650 },
  { city: 'Düzce', district: 'Gümüşova - Gölyaka', x: 850, z: -250 },
  { city: 'Düzce', district: 'Düzce Merkez Üs', x: 1150, z: -180, isMilitary: true },
  { city: 'Düzce', district: 'Kaynaşlı', x: 1450, z: -260 },
  { city: 'Akçakoca', district: 'Akçakoca Liman', x: 1200, z: 680 }
];

export class MarmaraWorld {
  private readonly chunks = new Map<string, Mesh>();
  private readonly chunkSize = 240;
  private readonly terrainMat: StandardMaterial;
  public readonly buildingBounds: BoundingBox[] = [];
  public readonly lootDrops: LootDrop[] = [];

  constructor(private readonly scene: Scene) {
    this.terrainMat = new StandardMaterial('marmaraTerrainMat', this.scene);
    this.terrainMat.diffuseColor = new Color3(0.24, 0.34, 0.21);
    this.terrainMat.specularColor = new Color3(0.03, 0.03, 0.03);

    this.createWaterBodies();
    this.buildCitiesForestsAndLoot();
  }

  public getHeightAt(x: number, z: number): number {
    if (z > 620) return -3.5; // Karadeniz
    if (x > -1690 && x < -1645 && z > -350 && z < 620) return -4.0; // İstanbul Boğazı
    if (x > -1150 && x < -560 && z > -385 && z < -290) return -4.0; // İzmit Körfezi
    if (Math.hypot(x + 150, z + 360) < 90) return -2.5; // Sapanca Gölü

    const kartepeDist = Math.hypot(x + 350, z + 480);
    const mountain = Math.max(0, 75 - kartepeDist * 0.24);
    const hills = (Math.sin(x * 0.0045) + Math.cos(z * 0.0045)) * 6;
    return Math.max(0.2, hills + mountain);
  }

  private createWaterBodies(): void {
    const sea = MeshBuilder.CreateGround('seaMesh', { width: 5400, height: 3200, subdivisions: 2 }, this.scene);
    sea.position.y = -0.6;
    sea.isPickable = false;
    const mat = new StandardMaterial('seaMat', this.scene);
    mat.diffuseColor = new Color3(0.06, 0.27, 0.41);
    sea.material = mat;
  }

  public updateChunks(playerPos: Vector3, viewRadius: number): void {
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
        if (!this.chunks.has(key)) this.createChunk(gx, gz, key);
      }
    }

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
    chunk.isPickable = false;

    const positions = chunk.getVerticesData(VertexBuffer.PositionKind);
    if (positions) {
      for (let i = 0; i < positions.length; i += 3) {
        positions[i + 1] = this.getHeightAt(wx0 + positions[i], wz0 + positions[i + 2]);
      }
      chunk.updateVerticesData(VertexBuffer.PositionKind, positions);
      chunk.createNormals(true);
    }
    chunk.material = this.terrainMat;
    this.chunks.set(key, chunk);
  }

  private buildCitiesForestsAndLoot(): void {
    const cityMat = new StandardMaterial('cityMat', this.scene);
    cityMat.diffuseColor = new Color3(0.66, 0.63, 0.58);

    const milMat = new StandardMaterial('milMat', this.scene);
    milMat.diffuseColor = new Color3(0.27, 0.32, 0.19);

    const lootMat = new StandardMaterial('lootMat', this.scene);
    lootMat.diffuseColor = new Color3(0.92, 0.68, 0.15);

    MARMARA_REGIONS.forEach((reg, rIdx) => {
      const count = reg.city === 'İstanbul' ? 12 : 7;
      for (let i = 0; i < count; i++) {
        const bx = reg.x + ((i % 4) - 1.5) * 26;
        const bz = reg.z + (Math.floor(i / 4) - 1) * 26;
        const by = this.getHeightAt(bx, bz);
        if (by < 0) continue;

        const h = reg.city === 'İstanbul' ? 14 + (i % 3) * 6 : 6 + (i % 2) * 3.5;
        const bMesh = MeshBuilder.CreateBox(`bld_${rIdx}_${i}`, { width: 12, height: h, depth: 12 }, this.scene);
        bMesh.position.set(bx, by + h / 2, bz);
        bMesh.material = reg.isMilitary ? milMat : cityMat;
        bMesh.computeWorldMatrix(true);
        this.buildingBounds.push(bMesh.getBoundingInfo().boundingBox);
      }

      // Her bölgeye ganimet sandığı yerleştir (Askerî bölgelerde daha yüksek)
      const lx = reg.x + 8;
      const lz = reg.z + 8;
      const ly = Math.max(0.4, this.getHeightAt(lx, lz));
      const box = MeshBuilder.CreateBox(`loot_${rIdx}`, { width: 0.9, height: 0.6, depth: 0.7 }, this.scene);
      box.position.set(lx, ly + 0.3, lz);
      box.material = lootMat;
      box.isPickable = false;

      this.lootDrops.push({
        id: `loot_${rIdx}`,
        label: reg.isMilitary ? 'Askerî Mühimmat & Zırh' : 'İlk Yardım & 5.56mm Mermi',
        type: reg.isMilitary ? 'armor' : 'heal',
        amount: reg.isMilitary ? 50 : 30,
        mesh: box
      });
    });

    // Kartepe - Düzce ormanları (InstancedMesh)
    const baseTree = MeshBuilder.CreateCylinder(
      'baseTree',
      { diameterTop: 0.3, diameterBottom: 4.5, height: 8, tessellation: 6 },
      this.scene
    );
    const treeMat = new StandardMaterial('treeMat', this.scene);
    treeMat.diffuseColor = new Color3(0.11, 0.25, 0.12);
    baseTree.material = treeMat;
    baseTree.isVisible = false;
    baseTree.isPickable = false;

    for (let i = 0; i < 650; i++) {
      const tx = -450 + ((i * 73) % 1950);
      const tz = -550 + ((i * 137) % 1050);
      const ty = this.getHeightAt(tx, tz);
      if (ty < 0.3) continue;
      const inst = baseTree.createInstance(`tree_${i}`);
      inst.position.set(tx, ty + 4, tz);
      inst.isPickable = false;
    }
  }

  public getNearestRegion(pos: Vector3): RegionInfo {
    let best = MARMARA_REGIONS;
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
