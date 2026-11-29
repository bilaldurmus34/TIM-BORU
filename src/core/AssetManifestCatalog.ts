export interface ManifestAssetEntry {
  name: string;
  category: string;
  fileName: string;
  dim: number;
}

export const ASSET_CATEGORIES: Record<string, ManifestAssetEntry[]> = {
  characters: [
    { name: 'tactical_soldier', category: 'characters', fileName: 'characters_tactical_soldier_blockout.glb', dim: 1.8 }
  ],
  weapons: [
    { name: 'mpt_76', category: 'weapons', fileName: 'weapons_mpt_76_rifle.glb', dim: 0.88 },
    { name: 'm416', category: 'weapons', fileName: 'weapons_m416_rifle.glb', dim: 0.85 },
    { name: 'akm', category: 'weapons', fileName: 'weapons_akm_rifle.glb', dim: 0.88 },
    { name: 'mp5', category: 'weapons', fileName: 'weapons_mp5_smg.glb', dim: 0.62 },
    { name: 'ump45', category: 'weapons', fileName: 'weapons_ump45_smg.glb', dim: 0.65 },
    { name: 'jng90', category: 'weapons', fileName: 'weapons_jng90_sniper_rifle.glb', dim: 1.15 },
    { name: 'awm', category: 'weapons', fileName: 'weapons_awm_sniper_rifle.glb', dim: 1.18 },
    { name: 'pistol', category: 'weapons', fileName: 'weapons_service_pistol.glb', dim: 0.3 },
    { name: 'shotgun', category: 'weapons', fileName: 'weapons_shotgun.glb', dim: 0.92 }
  ],
  vehicles: [
    { name: 'jeep', category: 'vehicles', fileName: 'vehicles_tactical_jeep.glb', dim: 4.4 },
    { name: 'apc', category: 'vehicles', fileName: 'vehicles_armored_transport.glb', dim: 6.2 },
    { name: 'buggy', category: 'vehicles', fileName: 'vehicles_buggy.glb', dim: 3.6 },
    { name: 'moto', category: 'vehicles', fileName: 'vehicles_motorcycle.glb', dim: 2.2 },
    { name: 'pickup', category: 'vehicles', fileName: 'vehicles_pickup_truck.glb', dim: 4.8 }
  ]
};
