import { AbstractMesh, Scene, Vector3 } from '@babylonjs/core';
import { AssetRegistry } from '../core/AssetRegistry';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export interface ActiveGlbLoot {
  label: string;
  type: 'heal' | 'armor' | 'ammo';
  value: number;
  position: Vector3;
  meshes: AbstractMesh[];
}

export class InteractiveGlbLootSystem {
  public readonly items: ActiveGlbLoot[] = [];
  private readonly registry: AssetRegistry;

  constructor(scene: Scene, private readonly world: MarmaraWorld) {
    this.registry = new AssetRegistry(scene);
    this.spawnInteractiveLoots();
  }

  private async spawnInteractiveLoots(): Promise<void> {
    const defs = [
      { file: 'equipment_medical_kit.glb', label: 'İlk Yardım Çantası (+40 Can)', type: 'heal' as const, val: 40, dim: 0.55 },
      { file: 'equipment_armor_plate.glb', label: 'Balistik Plaka (+50 Zırh)', type: 'armor' as const, val: 50, dim: 0.45 },
      { file: 'loot_ammo_box.glb', label: '5.56mm & 7.62mm Cephane (+60)', type: 'ammo' as const, val: 60, dim: 0.7 },
      { file: 'equipment_medkit_large.glb', label: 'Tam Sağlık Çantası (+100 Can)', type: 'heal' as const, val: 100, dim: 0.65 }
    ];

    for (let rIdx = 0; rIdx < MARMARA_REGIONS.length; rIdx++) {
      const reg = MARMARA_REGIONS.at(rIdx)!;
      const d = defs.at(rIdx % defs.length)!;
      const pos = new Vector3(reg.x + 6, Math.max(0.3, this.world.getHeightAt(reg.x + 6, reg.z + 6)), reg.z + 6);

      const meshes = await this.registry.spawnInstance(d.file, `iLoot_${rIdx}`, pos, 0, d.dim, true);
      if (meshes.length > 0) {
        this.items.push({ label: d.label, type: d.type, value: d.val, position: pos, meshes });
      }
    }
  }

  public collectNearby(playerPos: Vector3, interactPressed: boolean): ActiveGlbLoot | null {
    const idx = this.items.findIndex((it) => Vector3.Distance(playerPos, it.position) < 3.2);
    if (idx < 0 || !interactPressed) return null;

    const item = this.items.at(idx)!;
    item.meshes.forEach((m) => m.dispose());
    this.items.splice(idx, 1);
    return item;
  }

  public getPrompt(playerPos: Vector3): string {
    const found = this.items.find((it) => Vector3.Distance(playerPos, it.position) < 3.2);
    return found ? `[F] Al: ${found.label}` : '';
  }
}
