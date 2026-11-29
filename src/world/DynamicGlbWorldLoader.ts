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
      this.spawnFleetVehicles(),
      this.spawnLootAndProps()
    ]);
  }

  private async spawnNatureAssets(): Promise<void> {
    const natureConfigs = [
      { file: 'environment_pine_tree.glb', count: 220, height: 8.5, spread: 97 },
      { file: 'environment_deciduous_tree.glb', count: 180, height: 7.5, spread: 113 },
      { file: 'environment_bush.glb', count: 260, height: 1.4, spread: 71 },
      { file: 'environment_rock_large.glb', count: 140, height: 2.8, spread: 131 }
    ];

    for (const cfg of natureConfigs) {
      try {
        const res = await SceneLoader.ImportMeshAsync('', this.baseUrl, cfg.file, this.scene);
        const root = res.meshes.at(0);
        if (!root) continue;
        root.computeWorldMatrix(true);
        const b = root.getHierarchyBoundingVectors(true);
        const s = cfg.height / Math.max(0.1, b.max.y - b.min.y);

        const meshes = res.meshes.filter((m): m is Mesh => m instanceof Mesh && m.getTotalVertices() > 0);
        meshes.forEach((m) => { m.isVisible = false; m.isPickable = false; });

        for (let i = 0; i < cfg.count; i++) {
          const tx = -1880 + ((i * cfg.spread) % 3350);
          const tz = -520 + ((i * (cfg.spread + 42)) % 1020);
          const ty = this.world.getHeightAt(tx, tz);
          if (ty < 0.3 || ty > 85) continue;

          meshes.forEach((tm, mIdx) => {
            const inst = tm.createInstance(`${cfg.file}_${i}_${mIdx}`);
            inst.position.set(tx, ty, tz);
            inst.scaling.set(s, s, s);
            inst.rotation.y = (i * 0.85) % Math.PI;
            inst.isPickable = false;
          });
        }
      } catch {}
    }
  }

  private async spawnCivilAndMilitaryBuildings(): Promise<void> {
    const civilFiles = [
      { file: 'buildings_apartment_block.glb', targetH: 14.0 },
      { file: 'buildings_village_house.glb', targetH: 6.2 },
      { file: 'buildings_warehouse.glb', targetH: 7.5 }
    ];
    const milFiles = [
      { file: 'buildings_military_hangar.glb', targetH: 9.5 },
      { file: 'buildings_watch_tower.glb', targetH: 12.0 },
      { file: 'buildings_checkpoint_guard_post.glb', targetH: 4.5 }
    ];

    const loadTemplates = async (list: { file: string; targetH: number }[]) => {
      const out: { meshes: Mesh[]; scale: number; name: string }[] = [];
      for (const item of list) {
        try {
          const res = await SceneLoader.ImportMeshAsync('', this.baseUrl, item.file, this.scene);
          const root = res.meshes.at(0);
          if (!root) continue;
          root.computeWorldMatrix(true);
          const b = root.getHierarchyBoundingVectors(true);
          const s = item.targetH / Math.max(0.1, b.max.y - b.min.y);
          const meshes = res.meshes.filter((m): m is Mesh => m instanceof Mesh && m.getTotalVertices() > 0);
          meshes.forEach((m) => { m.isVisible = false; m.isPickable = false; });
          out.push({ meshes, scale: s, name: item.file });
        } catch {}
      }
      return out;
    };

    const civilTpls = await loadTemplates(civilFiles);
    const milTpls = await loadTemplates(milFiles);

    MARMARA_REGIONS.forEach((reg, rIdx) => {
      const pool = reg.isMilitary ? milTpls : civilTpls;
      if (pool.length === 0) return;

      for (let i = 0; i < 6; i++) {
        const bx = reg.x + ((i % 3) - 1) * 38;
        const bz = reg.z + (Math.floor(i / 3) - 1) * 38;
        const by = this.world.getHeightAt(bx, bz);
        const nearBridge = (Math.abs(bz - 115) < 52 || Math.abs(bz - 420) < 52) && bx > -1780 && bx < -1540;
        if (by < 0.3 || nearBridge) continue;

        const tpl = pool.at((i + rIdx) % pool.length)!;
        tpl.meshes.forEach((tm, mIdx) => {
          const inst = tm.createInstance(`glbBld_${rIdx}_${i}_${mIdx}`);
          inst.position.set(bx, by, bz);
          inst.scaling.set(tpl.scale, tpl.scale, tpl.scale);
          inst.rotation.y = (i % 4) * (Math.PI / 2);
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
      { file: 'vehicles_pickup_truck.glb', len: 4.8 },
      { file: 'vehicles_motorcycle.glb', len: 2.2 },
      { file: 'aircraft_military_helicopter.glb', len: 9.5 }
    ];

    for (let idx = 0; idx < vehicleFiles.length; idx++) {
      const v = vehicleFiles.at(idx)!;
      try {
        const res = await SceneLoader.ImportMeshAsync('', this.baseUrl, v.file, this.scene);
        const tpl = res.meshes.at(0);
        if (!tpl) continue;
        tpl.computeWorldMatrix(true);
        const b = tpl.getHierarchyBoundingVectors(true);
        const s = v.len / Math.max(0.1, b.max.z - b.min.z, b.max.x - b.min.x);
        res.meshes.forEach((m) => (m.isPickable = false));
        tpl.setEnabled(false);

        const reg = MARMARA_REGIONS.at((idx * 2) % MARMARA_REGIONS.length)!;
        const clone = tpl.clone(`fleetVeh_${idx}`, null);
        if (!clone) continue;
        clone.setEnabled(true);
        clone.rotationQuaternion = null;
        clone.scaling = new Vector3(s, s, s);
        const px = reg.x + 16;
        const pz = reg.z + 12;
        clone.position.set(px, Math.max(0.3, this.world.getHeightAt(px, pz)), pz);
      } catch {}
    }
  }

  private async spawnLootAndProps(): Promise<void> {
    const props = [
      { file: 'environment_street_light.glb', h: 6.0, ox: 12, oz: 12 },
      { file: 'environment_road_barrier.glb', h: 1.2, ox: -10, oz: 10 },
      { file: 'loot_supply_crate.glb', h: 1.3, ox: 8, oz: -8 },
      { file: 'loot_ammo_box.glb', h: 0.7, ox: -6, oz: -6 },
      { file: 'loot_medical_supply_box.glb', h: 0.7, ox: 6, oz: 6 },
      { file: 'equipment_tactical_vest.glb', h: 0.8, ox: -8, oz: 5 }
    ];

    for (const p of props) {
      try {
        const res = await SceneLoader.ImportMeshAsync('', this.baseUrl, p.file, this.scene);
        const root = res.meshes.at(0);
        if (!root) continue;
        root.computeWorldMatrix(true);
        const b = root.getHierarchyBoundingVectors(true);
        const s = p.h / Math.max(0.1, b.max.y - b.min.y);
        const meshes = res.meshes.filter((m): m is Mesh => m instanceof Mesh && m.getTotalVertices() > 0);
        meshes.forEach((m) => { m.isVisible = false; m.isPickable = false; });

        MARMARA_REGIONS.forEach((reg, rIdx) => {
          const px = reg.x + p.ox;
          const pz = reg.z + p.oz;
          const py = this.world.getHeightAt(px, pz);
          if (py < 0.25) return;

          meshes.forEach((tm, mIdx) => {
            const inst = tm.createInstance(`prop_${p.file}_${rIdx}_${mIdx}`);
            inst.position.set(px, py, pz);
            inst.scaling.set(s, s, s);
            inst.isPickable = false;
          });
        });
      } catch {}
    }
  }
}
