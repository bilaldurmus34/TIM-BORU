import {
  BoundingBox,
  Color3,
  DynamicTexture,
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
    this.terrainMat.diffuseColor = new Color3(0.24, 0.35, 0.21);
    this.terrainMat.specularColor = new Color3(0.03, 0.03, 0.03);

    this.createWaterBodies();
    this.buildBridgesAndHighways();
    this.buildCitiesForestsAndLoot();
  }

  public getHeightAt(x: number, z: number): number {
    const onB1 = x >= -1720 && x <= -1615 && Math.abs(z - 115) < 8;
    const onB2 = x >= -1720 && x <= -1615 && Math.abs(z - 420) < 8;
    if (onB1 || onB2) return 14.0;

    if (z > 620) return -3.5;
    if (x > -1690 && x < -1645 && z > -350 && z < 620) return -4.0;
    if (x > -1150 && x < -560 && z > -385 && z < -290) return -4.0;
    if (Math.hypot(x + 150, z + 360) < 90) return -2.5;

    const kDist = Math.hypot(x + 350, z + 480);
    const mountain = Math.max(0, 75 - kDist * 0.24);
    const hills = (Math.sin(x * 0.0045) + Math.cos(z * 0.0045)) * 6;
    return Math.max(0.2, hills + mountain);
  }

  private createWaterBodies(): void {
    const sea = MeshBuilder.CreateGround('sea', { width: 5400, height: 3200, subdivisions: 2 }, this.scene);
    sea.position.y = -0.6;
    sea.isPickable = false;
    const mat = new StandardMaterial('seaMat', this.scene);
    mat.diffuseColor = new Color3(0.05, 0.28, 0.44);
    sea.material = mat;
  }

  private buildBridgesAndHighways(): void {
    const roadMat = new StandardMaterial('roadMat', this.scene);
    roadMat.diffuseColor = new Color3(0.15, 0.16, 0.18);
    const towerMat = new StandardMaterial('towerMat', this.scene);
    towerMat.diffuseColor = new Color3(0.82, 0.84, 0.86);

        const bridgeZs = new Array<number>(115, 420);
    bridgeZs.forEach((bz, idx) => {
      const deck = MeshBuilder.CreateBox(`bDeck_${idx}`, { width: 110, height: 1.2, depth: 14 }, this.scene);
      deck.position.set(-1667, 13.4, bz);
      deck.material = roadMat;

      const t1 = MeshBuilder.CreateBox(`bT1_${idx}`, { width: 3, height: 42, depth: 15 }, this.scene);
      t1.position.set(-1692, 20, bz);
      t1.material = towerMat;

      const t2 = MeshBuilder.CreateBox(`bT2_${idx}`, { width: 3, height: 42, depth: 15 }, this.scene);
      t2.position.set(-1642, 20, bz);
      t2.material = towerMat;
    });

    for (let i = 0; i < MARMARA_REGIONS.length - 1; i++) {
      const a = MARMARA_REGIONS.at(i)!;
      const b = MARMARA_REGIONS.at(i + 1)!;
      if (Math.abs(a.x - b.x) > 700 || (a.x < -1650 && b.x > -1650)) continue;

      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      const midX = (a.x + b.x) / 2;
      const midZ = (a.z + b.z) / 2;
      const midY = this.getHeightAt(midX, midZ);
      if (midY < 0.2) continue;

      const road = MeshBuilder.CreateBox(`hw_${i}`, { width: dist, height: 0.25, depth: 8 }, this.scene);
      road.position.set(midX, midY + 0.15, midZ);
      road.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
      road.material = roadMat;
      road.isPickable = false;
    }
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

    const pos = chunk.getVerticesData(VertexBuffer.PositionKind);
    if (pos) {
      for (let i = 0; i < pos.length; i += 3) {
        pos[i + 1] = this.getHeightAt(wx0 + pos[i], wz0 + pos[i + 2]);
      }
      chunk.updateVerticesData(VertexBuffer.PositionKind, pos);
      chunk.createNormals(true);
    }
    chunk.material = this.terrainMat;
    this.chunks.set(key, chunk);
  }

  private createWindowTex(): DynamicTexture {
    const tex = new DynamicTexture('winTex', { width: 128, height: 128 }, this.scene, false);
    const ctx = tex.getContext();
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#1e293b';
    for (let y = 10; y < 120; y += 26) {
      for (let x = 10; x < 120; x += 26) ctx.fillRect(x, y, 14, 16);
    }
    tex.update();
    return tex;
  }

  private buildCitiesForestsAndLoot(): void {
    const cityMat = new StandardMaterial('cityMat', this.scene);
    cityMat.diffuseTexture = this.createWindowTex();

    const roofMat = new StandardMaterial('roofMat', this.scene);
    roofMat.diffuseColor = new Color3(0.55, 0.22, 0.16);

    const milMat = new StandardMaterial('milMat', this.scene);
    milMat.diffuseColor = new Color3(0.27, 0.32, 0.19);

    const lootMat = new StandardMaterial('lootMat', this.scene);
    lootMat.diffuseColor = new Color3(0.95, 0.72, 0.12);

    MARMARA_REGIONS.forEach((reg, rIdx) => {
      const count = reg.city === 'İstanbul' ? 14 : 8;
      for (let i = 0; i < count; i++) {
        const bx = reg.x + ((i % 4) - 1.5) * 28;
        const bz = reg.z + (Math.floor(i / 4) - 1) * 28;
        const by = this.getHeightAt(bx, bz);
        if (by < 0) continue;

        const h = reg.city === 'İstanbul' ? 15 + (i % 3) * 6 : 6.5 + (i % 2) * 3.5;
        const bMesh = MeshBuilder.CreateBox(`bld_${rIdx}_${i}`, { width: 12, height: h, depth: 12 }, this.scene);
        bMesh.position.set(bx, by + h / 2, bz);
        bMesh.material = reg.isMilitary ? milMat : cityMat;
        bMesh.computeWorldMatrix(true);
        this.buildingBounds.push(bMesh.getBoundingInfo().boundingBox);

        if (!reg.isMilitary && reg.city !== 'İstanbul') {
          const roof = MeshBuilder.CreateCylinder(
            `rf_${rIdx}_${i}`,
            { diameterTop: 0, diameterBottom: 16.5, height: 3.2, tessellation: 4 },
            this.scene
          );
          roof.position.set(bx, by + h + 1.6, bz);
          roof.rotation.y = Math.PI / 4;
          roof.material = roofMat;
          roof.isPickable = false;
        }
      }

      const lx = reg.x + 8;
      const lz = reg.z + 8;
      const ly = Math.max(0.4, this.getHeightAt(lx, lz));
      const box = MeshBuilder.CreateBox(`loot_${rIdx}`, { width: 1.0, height: 0.65, depth: 0.75 }, this.scene);
      box.position.set(lx, ly + 0.32, lz);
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

    const baseTrunk = MeshBuilder.CreateCylinder('bTrunk', { diameter: 0.65, height: 3.2, tessellation: 6 }, this.scene);
    const trunkMat = new StandardMaterial('trunkMat', this.scene);
    trunkMat.diffuseColor = new Color3(0.32, 0.21, 0.12);
    baseTrunk.material = trunkMat;
    baseTrunk.isVisible = false;

    const baseCrown = MeshBuilder.CreateCylinder('bCrown', { diameterTop: 0.3, diameterBottom: 4.6, height: 7.5, tessellation: 7 }, this.scene);
    const treeMat = new StandardMaterial('treeMat', this.scene);
    treeMat.diffuseColor = new Color3(0.11, 0.27, 0.13);
    baseCrown.material = treeMat;
    baseCrown.isVisible = false;

    for (let i = 0; i < 650; i++) {
      const tx = -450 + ((i * 73) % 1950);
      const tz = -550 + ((i * 137) % 1050);
      const ty = this.getHeightAt(tx, tz);
      if (ty < 0.3) continue;

      const tInst = baseTrunk.createInstance(`tr_${i}`);
      tInst.position.set(tx, ty + 1.6, tz);
      tInst.isPickable = false;

      const cInst = baseCrown.createInstance(`cr_${i}`);
      cInst.position.set(tx, ty + 6.2, tz);
      cInst.isPickable = false;
    }
  }

  public getNearestRegion(pos: Vector3): RegionInfo {
    let best: RegionInfo = MARMARA_REGIONS.at(0)!;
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
