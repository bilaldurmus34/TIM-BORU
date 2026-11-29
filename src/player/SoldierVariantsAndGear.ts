import { Color3 } from '@babylonjs/core';

export interface SoldierPreset {
  id: string;
  name: string;
  camoColor: Color3;
  vestColor: Color3;
}

export const SOLDIER_VARIANTS: SoldierPreset[] = [
  { id: 'v1', name: 'Börü Orman', camoColor: new Color3(0.18, 0.24, 0.15), vestColor: new Color3(0.11, 0.12, 0.11) },
  { id: 'v2', name: 'Anadolu Bozkır', camoColor: new Color3(0.42, 0.36, 0.24), vestColor: new Color3(0.22, 0.2, 0.16) },
  { id: 'v3', name: 'Gece Operasyon', camoColor: new Color3(0.1, 0.12, 0.15), vestColor: new Color3(0.06, 0.07, 0.09) },
  { id: 'v4', name: 'Karadeniz Sis', camoColor: new Color3(0.24, 0.29, 0.27), vestColor: new Color3(0.15, 0.17, 0.16) },
  { id: 'v5', name: 'Kartepe Kış', camoColor: new Color3(0.75, 0.78, 0.8), vestColor: new Color3(0.28, 0.31, 0.34) },
  { id: 'v6', name: 'Marmara Kıyı', camoColor: new Color3(0.21, 0.27, 0.31), vestColor: new Color3(0.12, 0.15, 0.18) },
  { id: 'v7', name: 'Jandarma Komando', camoColor: new Color3(0.16, 0.22, 0.26), vestColor: new Color3(0.09, 0.12, 0.14) },
  { id: 'v8', name: 'Özel Tim Kum', camoColor: new Color3(0.52, 0.45, 0.32), vestColor: new Color3(0.26, 0.22, 0.17) }
];
