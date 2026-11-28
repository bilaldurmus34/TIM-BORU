import {
  BoundingBox,
  Color3,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  PBRMaterial,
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
  private readonly terrainMat: PBRMaterial;
  public readonly buildingBounds: BoundingBox[] = [];
  public readonly lootDrops: LootDrop[] = [];

  constructor(private readonly scene: Scene) {
    this.terrainMat = new PBRMaterial('terrainPBR', this.scene);
    this.terrainMat.albedoTexture = this.createGrassSoilTexture();
    this.terrainMat.roughness = 0.92;
    this.terrainMat.metallic = 0.0;

    this.createWaterBodies();
    this.buildBridgesAndHighways();
    this.buildCitiesForestsAndLoot();
  }

  private createGrassSoilTexture(): DynamicTexture {
    const tex = new DynamicTexture('grassTex', { width: 256, height: 256 }, this.scene, true);
    const ctx = tex.getContext();
    ctx.fillStyle = '#364d2b';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 1800; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 256;
      ctx.fillStyle = i % 3 === 0 ? '#2b3e22' : i % 3 === 1 ? '#445e35' : '#4e4634';
      ctx.fillRect(x, y, 3, 3);
    }
    tex.uScale = 18;
    tex.vScale = 18;
    tex.update();
    return tex;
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

    const waterMat = new PBRMaterial('waterPBR', this.scene);
    waterMat.albedoColor = new Color3(0.03, 0.18, 0.28);
    waterMat.roughness = 0.14;
    waterMat.metallic = 0.65;
    sea.material = waterMat;
  }

  private buildBridgesAndHighways(): void {
    const roadMat = new PBRMaterial('roadPBR', this.scene);
    roadMat.albedoTexture = this.createAsphaltTexture();
    roadMat.roughness = 0.82;
    roadMat.metallic = 0.05;

    const towerMat = new PBRMaterial('towerPBR', this.scene);
    towerMat.albedoColor = new Color3(0.84, 0.85, 0.87);
    towerMat.roughness = 0.4;
    towerMat.metallic = 0.45;

    const bridgeZs = new Array<number>(115, 420);
    bridgeZs.forEach((bz, idx) => {
      const deck = MeshBuilder.CreateBox(`bDeck_${idx}`, { width: 112, height: 1.2, depth: 14 }, this.scene);
      deck.position.set(-1667, 13.4, bz);
      deck.material = roadMat;

      const t1 = MeshBuilder.CreateBox(`bT1_${idx}`, { width: 3.2, height: 46, depth: 15 }, this.scene);
      t1.position.set(-1692, 22, bz);
      t1.material = towerMat;

      const t2 = MeshBuilder.CreateBox(`bT2_${idx}`, { width: 3.2, height: 46, depth: 15 }, this.scene);
      t2.position.set(-1642, 22, bz);
      t2.material = towerMat;

      // Asma köprü çelik taşıyıcı halatları
      const cable1 = MeshBuilder.CreateLines(`cab1_${idx}`, {
        points: [new Vector3(-1722, 14, bz - 6), new Vector3(-1692, 44, bz - 6), new Vector3(-1667, 17, bz - 6), new Vector3(-1642, 44, bz - 6), new Vector3(-1612, 14, bz - 6)]
      }, this.scene);
      cable1.color = new Color3(0.8, 0.82, 0.85);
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

      const road = MeshBuilder.CreateBox(`hw_${i}`, { width: dist, height: 0.25, depth: 8.5 }, this.scene);
      road.position.set(midX, midY + 0.15, midZ);
      road.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
      road.material = roadMat;
      road.isPickable = false;
    }
  }

  private createAsphaltTexture(): DynamicTexture {
    const tex = new DynamicTexture('asphaltTex', { width: 128, height: 64 }, this.scene, true);
    const ctx = tex.getContext();
    ctx.fillStyle = '#22252a';
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(10, 30, 36, 4);
    ctx.fillRect(74, 30, 36, 4);
    tex.uScale = 14;
    tex.update();
    return tex;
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
      { width: this.chunkSize, height: this.chunkSize, subdivisions: 20, updatable: true },
      this.scene
    );
    chunk.position.set(wx0, 0, wz0);
    chunk.isPickable = false;
    chunk.receiveShadows = true;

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

  private createFacadeTexture(): DynamicTexture {
    const tex = new DynamicTexture('facadeTex', { width: 256, height: 256 }, this.scene, true);
    const ctx = tex.getContext();
    ctx.fillStyle = '#b5afa6';
    ctx.fillRect(0, 0, 256, 256);

    for (let y = 14; y < 240; y += 44) {
      ctx.fillStyle = '#8c857b';
      ctx.fillRect(0, y - 4, 256, 4);
      for (let x = 16; x < 240; x += 48) {
        ctx.fillStyle = '#182433';
        ctx.fillRect(x, y, 28, 30);
        ctx.fillStyle = '#3b5978';
        ctx.fillRect(x + 3, y + 3, 10, 12);
      }
    }
    tex.update();
    return tex;
  }

  private buildCitiesForestsAndLoot(): void {
    const cityMat = new PBRMaterial('cityPBR', this.scene);
    cityMat.albedoTexture = this.createFacadeTexture();
    cityMat.roughness = 0.72;
    cityMat.metallic = 0.15;

    const roofMat = new PBRMaterial('roofPBR', this.scene);
    roofMat.albedoColor = new Color3(0.56, 0.21, 0.14);
    roofMat.roughness = 0.85;

    const milMat = new PBRMaterial('milPBR', this.scene);
    milMat.albedoColor = new Color3(0.24, 0.29, 0.18);
    milMat.roughness = 0.8;

    const lootMat = new StandardMaterial('lootMat', this.scene);
    lootMat.emissiveColor = new Color3(0.85, 0.62, 0.1);

    MARMARA_REGIONS.forEach((reg, rIdx) => {
      const count = reg.city === 'İstanbul' ? 14 : 8;
      for (let i = 0; i < count; i++) {
        const bx = reg.x + ((i % 4) - 1.5) * 28;
        const bz = reg.z + (Math.floor(i / 4) - 1) * 28;
        const by = this.getHeightAt(bx, bz);
        if (by < 0) continue;

        const h = reg.city === 'İstanbul' ? 16 + (i % 3) * 6 : 6.5 + (i % 2) * 3.5;
        const bMesh = MeshBuilder.CreateBox(`bld_${rIdx}_${i}`, { width: 12, height: h, depth: 12 }, this.scene);
        bMesh.position.set(bx, by + h / 2, bz);
        bMesh.material = reg.isMilitary ? milMat : cityMat;
        bMesh.receiveShadows = true;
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

    const baseTrunk = MeshBuilder.CreateCylinder('bTrunk', { diameter: 0.65, height: 3.4, tessellation: 8 }, this.scene);
    const trunkMat = new PBRMaterial('trunkPBR', this.scene);
    trunkMat.albedoColor = new Color3(0.28, 0.18, 0.1);
    trunkMat.roughness = 0.9;
    baseTrunk.material = trunkMat;
    baseTrunk.isVisible = false;

    const baseCrown = MeshBuilder.CreateSphere('bCrown', { diameter: 5.2, segments: 8 }, this.scene);
    const treeMat = new PBRMaterial('treePBR', this.scene);
    treeMat.albedoColor = new Color3(0.11, 0.26, 0.12);
    treeMat.roughness = 0.85;
    baseCrown.material = treeMat;
    baseCrown.isVisible = false;

    for (let i = 0; i < 650; i++) {
      const tx = -450 + ((i * 73) % 1950);
      const tz = -550 + ((i * 137) % 1050);
      const ty = this.getHeightAt(tx, tz);
      if (ty < 0.3) continue;

      const tInst = baseTrunk.createInstance(`tr_${i}`);
      tInst.position.set(tx, ty + 1.7, tz);
      tInst.isPickable = false;

      const cInst = baseCrown.createInstance(`cr_${i}`);
      cInst.position.set(tx, ty + 5.2, tz);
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
