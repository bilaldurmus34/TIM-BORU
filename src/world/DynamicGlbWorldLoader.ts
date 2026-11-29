import { Scene, Vector3 } from '@babylonjs/core';
import { AssetRegistry } from '../core/AssetRegistry';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export class DynamicGlbWorldLoader {
  private readonly registry: AssetRegistry;

  constructor(scene: Scene, private readonly world: MarmaraWorld) {
    this.registry = new AssetRegistry(scene);
    this.deployAllManifestAssets();
  }

  private async deployAllManifestAssets(): Promise<void> {
    await Promise.all([
      this.deployEnvironmentInstances(),
      this.deployBuildingInstances(),
      this.deployVehiclesAndAircraftProps(),
      this.deployLootAndEquipmentProps(),
      this.deployRemoteNpcBlockouts()
    ]);
  }

  private async deployEnvironmentInstances(): Promise<void> {
    const envSpecs = [
      { file: 'environment_pine_tree.glb', count: 95, dim: 8.5, step: 137 },
      { file: 'environment_deciduous_tree.glb', count: 80, dim: 7.5, step: 151 },
      { file: 'environment_rock_large.glb', count: 60, dim: 2.6, step: 173 },
      { file: 'environment_bush.glb', count: 85, dim: 1.4, step: 113 }
    ];

    for (const spec of envSpecs) {
      for (let i = 0; i < spec.count; i++) {
        const tx = -1880 + ((i * spec.step) % 3350);
        const tz = -520 + ((i * (spec.step + 41)) % 1020);
        const ty = this.world.getHeightAt(tx, tz);
        if (ty < 0.3 || ty > 85) continue;

        await this.registry.spawnInstance(
          spec.file,
          `env_${spec.file}_${i}`,
          new Vector3(tx, ty, tz),
          (i * 0.85) % Math.PI,
          spec.dim,
          true
        );
      }
    }

    const urbanProps = [
      { file: 'environment_street_light.glb', dim: 5.8, ox: 12, oz: 12 },
      { file: 'environment_road_barrier.glb', dim: 2.2, ox: -10, oz: 10 },
      { file: 'environment_metal_fence_panel.glb', dim: 2.8, ox: 15, oz: -12 },
      { file: 'environment_road_sign.glb', dim: 2.6, ox: -14, oz: -12 },
      { file: 'environment_wooden_crate.glb', dim: 1.2, ox: 9, oz: 9 }
    ];

    for (let rIdx = 0; rIdx < MARMARA_REGIONS.length; rIdx++) {
      const reg = MARMARA_REGIONS.at(rIdx)!;
      for (const p of urbanProps) {
        const px = reg.x + p.ox;
        const pz = reg.z + p.oz;
        const py = this.world.getHeightAt(px, pz);
        if (py < 0.25) continue;
        await this.registry.spawnInstance(p.file, `uProp_${p.file}_${rIdx}`, new Vector3(px, py, pz), 0, p.dim, true);
      }
    }
  }

  private async deployBuildingInstances(): Promise<void> {
    const civilBuildings = [
      { file: 'buildings_apartment_block.glb', dim: 13.0 },
      { file: 'buildings_village_house.glb', dim: 6.5 },
      { file: 'buildings_warehouse.glb', dim: 8.5 }
    ];
    const militaryBuildings = [
      { file: 'buildings_military_hangar.glb', dim: 11.5 },
      { file: 'buildings_watch_tower.glb', dim: 12.0 },
      { file: 'buildings_checkpoint_guard_post.glb', dim: 4.5 }
    ];

    for (let rIdx = 0; rIdx < MARMARA_REGIONS.length; rIdx++) {
      const reg = MARMARA_REGIONS.at(rIdx)!;
      const pool = reg.isMilitary ? militaryBuildings : civilBuildings;

      for (let i = 0; i < 3; i++) {
        const bx = reg.x + (i - 1) * 32;
        const bz = reg.z + (i % 2 === 0 ? -26 : 26);
        const by = this.world.getHeightAt(bx, bz);
        const nearBridge = (Math.abs(bz - 115) < 52 || Math.abs(bz - 420) < 52) && bx > -1780 && bx < -1540;
        if (by < 0.3 || nearBridge) continue;

        const chosen = pool.at((rIdx + i) % pool.length)!;
        await this.registry.spawnInstance(
          chosen.file,
          `bld_${rIdx}_${i}`,
          new Vector3(bx, by, bz),
          (i % 4) * (Math.PI / 2),
          chosen.dim,
          true
        );
      }
    }
  }

  private async deployVehiclesAndAircraftProps(): Promise<void> {
    // Mevcut fizik sistemini bozmadan görsel araç ve hava aracı modelleri yerleştirilir
    const fleet = [
      { file: 'vehicles_tactical_jeep.glb', dim: 4.4, regIdx: 0 },
      { file: 'vehicles_armored_transport.glb', dim: 6.2, regIdx: 8 },
      { file: 'vehicles_buggy.glb', dim: 3.6, regIdx: 3 },
      { file: 'vehicles_motorcycle.glb', dim: 2.2, regIdx: 1 },
      { file: 'vehicles_pickup_truck.glb', dim: 4.8, regIdx: 4 },
      { file: 'aircraft_military_helicopter.glb', dim: 9.5, regIdx: 8 },
      { file: 'aircraft_transport_airplane.glb', dim: 16.0, regIdx: 14 },
      { file: 'aircraft_surveillance_drone.glb', dim: 1.8, regIdx: 3 },
      { file: 'aircraft_parachute_canopy.glb', dim: 4.5, regIdx: 0 }
    ];

    for (let i = 0; i < fleet.length; i++) {
      const item = fleet.at(i)!;
      const reg = MARMARA_REGIONS.at(item.regIdx % MARMARA_REGIONS.length)!;
      const px = reg.x + 18;
      const pz = reg.z + 14;
      const py = Math.max(0.3, this.world.getHeightAt(px, pz));
      const extraY = item.file.includes('drone') || item.file.includes('parachute') ? 6.0 : 0;

      await this.registry.spawnInstance(
        item.file,
        `vehProp_${i}`,
        new Vector3(px, py + extraY, pz),
        0,
        item.dim,
        true
      );
    }
  }

  private async deployLootAndEquipmentProps(): Promise<void> {
    const lootModels = [
      { file: 'loot_supply_crate.glb', dim: 1.3 },
      { file: 'loot_ammo_box.glb', dim: 0.7 },
      { file: 'loot_weapon_pickup_case.glb', dim: 1.1 },
      { file: 'loot_fuel_can.glb', dim: 0.65 },
      { file: 'loot_medical_supply_box.glb', dim: 0.75 },
      { file: 'equipment_ballistic_helmet.glb', dim: 0.45 },
      { file: 'equipment_tactical_vest.glb', dim: 0.75 },
      { file: 'equipment_backpack.glb', dim: 0.7 },
      { file: 'equipment_field_binoculars.glb', dim: 0.35 },
      { file: 'equipment_medical_kit.glb', dim: 0.5 },
      { file: 'equipment_frag_grenade.glb', dim: 0.25 },
      { file: 'equipment_medkit_large.glb', dim: 0.65 },
      { file: 'equipment_armor_plate.glb', dim: 0.45 },
      { file: 'weapons_m416_rifle.glb', dim: 0.85 },
      { file: 'weapons_akm_rifle.glb', dim: 0.88 },
      { file: 'weapons_ump45_smg.glb', dim: 0.65 },
      { file: 'weapons_awm_sniper_rifle.glb', dim: 1.15 },
      { file: 'weapons_service_pistol.glb', dim: 0.32 },
      { file: 'weapons_shotgun.glb', dim: 0.92 },
      { file: 'weapons_weapon_suppressor.glb', dim: 0.28 },
      { file: 'weapons_red_dot_sight.glb', dim: 0.22 },
      { file: 'weapons_extended_magazine.glb', dim: 0.25 }
    ];

    for (let i = 0; i < lootModels.length; i++) {
      const m = lootModels.at(i)!;
      const reg = MARMARA_REGIONS.at(i % MARMARA_REGIONS.length)!;
      const lx = reg.x + ((i % 5) - 2) * 5;
      const lz = reg.z + (Math.floor(i / 5) - 2) * 5;
      const ly = Math.max(0.3, this.world.getHeightAt(lx, lz));

      await this.registry.spawnInstance(
        m.file,
        `lootVis_${i}`,
        new Vector3(lx, ly + 0.1, lz),
        (i * 0.5) % Math.PI,
        m.dim,
        true
      );
    }
  }

  private async deployRemoteNpcBlockouts(): Promise<void> {
    // Madde 5: tactical_soldier_blockout.glb yalnızca uzak NPC/gözcü blockout görseli olarak kullanılır
    for (let rIdx = 0; rIdx < MARMARA_REGIONS.length; rIdx += 2) {
      const reg = MARMARA_REGIONS.at(rIdx)!;
      const nx = reg.x - 16;
      const nz = reg.z + 18;
      const ny = Math.max(0.3, this.world.getHeightAt(nx, nz));
      await this.registry.spawnInstance(
        'characters_tactical_soldier_blockout.glb',
        `npcSentry_${rIdx}`,
        new Vector3(nx, ny, nz),
        Math.PI,
        1.8,
        true
      );
    }
  }
}
