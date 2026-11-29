import { Mesh, Scene, SceneLoader, Vector3 } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export class DynamicGlbWorldLoader {
  private baseUrl = './models/';

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.initWorldModels();
  }

  private async resolveBasePath(): Promise<string> {
    try {
      const test = await fetch('./models/environment_pine_tree.glb', { method: 'HEAD' });
      if (test.ok) return './models/';
    } catch {}
    return './models/glg/';
  }

  private async initWorldModels(): Promise<void> {
    this.baseUrl = await this.resolveBasePath();
    await Promise.all([
      this.spawnNatureAssets(),
      this.spawnCivilAndMilitaryBuildings(),
      this.spawnFleetVehicles()
    ]);
  }

  private async spawnNatureAssets(): Promise<void> {
    const natureConfigs = [
      { file: 'environment_pine_tree.glb', count: 110, height: 8.5, spread: 137 },
      { file: 'environment_deciduous_tree.glb', count: 90, height: 7.5, spread: 151 },
      { file: 'environment_rock_large.glb', count: 70, height: 2.6, spread: 173 }
    ];

    for (const cfg of natureConfigs) {
      try {
        const res = await SceneLoader.ImportMeshAsync('', this.baseUrl, cfg.file, this.scene);
        const root = res.meshes.at(0);
        if (!root) continue;
        root.rotationQuaternion = null;
        root.rotation.x = -Math.PI / 2;
        root.computeWorldMatrix(true);
        const b = root.getHierarchyBoundingVectors(true);
        const s = cfg.height / Math.max(0.1, b.max.y - b.min.y);
        const yOffset = -b.min.y * s;

        const meshes = res.meshes.filter((m): m is Mesh => m instanceof Mesh && m.getTotalVertices() > 0);
        meshes.forEach((m) => { m.isVisible = false; m.isPickable = false; });

        for (let i = 0; i < cfg.count; i++) {
          const tx = -1880 + ((i * cfg.spread) % 3350);
          const tz = -520 + ((i * (cfg.spread + 42)) % 1020);
          const ty = this.world.getHeightAt(tx, tz);
          if (ty < 0.3 || ty > 85) continue;

          meshes.forEach((tm, mIdx) => {
            const inst = tm.createInstance(`${cfg.file}_${i}_${mIdx}`);
            inst.position.set(tx, ty + yOffset, tz);
            inst.rotation.x = -Math.PI / 2;
            inst.rotation.z = (i * 0.85) % Math.PI;
            inst.scaling.set(s, s, s);
            inst.isPickable = false;
          });
        }
      } catch {}
    }
  }

  private async spawnCivilAndMilitaryBuildings(): Promise<void> {
    const civilFiles = [
      { file: 'buildings_apartment_block.glb', targetH: 13.0 },
      { file: 'buildings_village_house.glb', targetH: 6.0 },
      { file: 'buildings_warehouse.glb', targetH: 7.2 }
    ];
    const milFiles = [
      { file: 'buildings_military_hangar.glb', targetH: 9.0 },
      { file: 'buildings_watch_tower.glb', targetH: 11.5 }
    ];

    const loadTemplates = async (list: { file: string; targetH: number }[]) => {
      const out: { meshes: Mesh[]; scale: number; yOffset: number; name: string }[] = [];
      for (const item of list) {
        try {
          const res = await SceneLoader.ImportMeshAsync('', this.baseUrl, item.file, this.scene);
          const root = res.meshes.at(0);
          if (!root) continue;
          root.rotationQuaternion = null;
          root.rotation.x = -Math.PI / 2;
          root.computeWorldMatrix(true);
          const b = root.getHierarchyBoundingVectors(true);
          const s = item.targetH / Math.max(0.1, b.max.y - b.min.y);
          const yOffset = -b.min.y * s;

          const meshes = res.meshes.filter((m): m is Mesh => m instanceof Mesh && m.getTotalVertices() > 0);
          meshes.forEach((m) => { m.isVisible = false; m.isPickable = false; });
          out.push({ meshes, scale: s, yOffset, name: item.file });
        } catch {}
      }
      return out;
    };

    const civilTpls = await loadTemplates(civilFiles);
    const milTpls = await loadTemplates(milFiles);

    MARMARA_REGIONS.forEach((reg, rIdx) => {
      const pool = reg.isMilitary ? milTpls : civilTpls;
      if (pool.length === 0) return;

      for (let i = 0; i < 4; i++) {
        const bx = reg.x + ((i % 2) === 0 ? -24 : 24);
        const bz = reg.z + (i < 2 ? -24 : 24);
        const by = this.world.getHeightAt(bx, bz);
        const nearBridge = (Math.abs(bz - 115) < 52 || Math.abs(bz - 420) < 52) && bx > -1780 && bx < -1540;
        if (by < 0.3 || nearBridge) continue;

        const tpl = pool.at((i + rIdx) % pool.length)!;
        tpl.meshes.forEach((tm, mIdx) => {
          const inst = tm.createInstance(`glbBld_${rIdx}_${i}_${mIdx}`);
          inst.position.set(bx, by + tpl.yOffset, bz);
          inst.rotation.x = -Math.PI / 2;
          inst.rotation.z = (i % 4) * (Math.PI / 2);
          inst.scaling.set(tpl.scale, tpl.scale, tpl.scale);
          inst.isPickable = false;
        });
      }
    });
  }

  private async spawnFleetVehicles(): Promise<void> {
    const vehicleFiles = [
      { file: 'vehicles_tactical_jeep.glb', len: 4.4 },
      { file: 'vehicles_armored_transport.glb', len: 6.2 },
      { file: 'vehicles_buggy.glb', len: 3.6 },
      { file: 'aircraft_military_helicopter.glb', len: 9.5 }
    ];

    for (let idx = 0; idx < vehicleFiles.length; idx++) {
      const v = vehicleFiles.at(idx)!;
      try {
        const res = await SceneLoader.ImportMeshAsync('', this.baseUrl, v.file, this.scene);
        const tpl = res.meshes.at(0);
        if (!tpl) continue;
        tpl.rotationQuaternion = null;
        tpl.rotation.x = -Math.PI / 2;
        tpl.computeWorldMatrix(true);
        const b = tpl.getHierarchyBoundingVectors(true);
        const s = v.len / Math.max(0.1, b.max.z - b.min.z, b.max.x - b.min.x);
        const yOffset = -b.min.y * s;

        res.meshes.forEach((m) => (m.isPickable = false));
        tpl.setEnabled(false);

        const reg = MARMARA_REGIONS.at((idx * 2) % MARMARA_REGIONS.length)!;
        const clone = tpl.clone(`fleetVeh_${idx}`, null);
        if (!clone) continue;
        clone.setEnabled(true);
        clone.rotationQuaternion = null;
        clone.rotation.x = -Math.PI / 2;
        clone.scaling = new Vector3(s, s, s);
        const px = reg.x + 16;
        const pz = reg.z + 12;
        clone.position.set(px, Math.max(0.3, this.world.getHeightAt(px, pz)) + yOffset, pz);
      } catch {}
    }
  }
}
