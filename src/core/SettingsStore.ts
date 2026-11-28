export interface GameSettings {
  cameraSens: number;
  adsSens: number;
  scope2xSens: number;
  scope4xSens: number;
  scope8xSens: number;
  fov: number;
  autoLoot: boolean;
  showDamageNumbers: boolean;
  masterVolume: number;
}

const DEFAULT_SETTINGS: GameSettings = {
  cameraSens: 100,
  adsSens: 75,
  scope2xSens: 60,
  scope4xSens: 42,
  scope8xSens: 25,
  fov: 65,
  autoLoot: true,
  showDamageNumbers: true,
  masterVolume: 80
};

export class SettingsStore {
  public static data: GameSettings = SettingsStore.load();

  public static load(): GameSettings {
    try {
      const raw = localStorage.getItem('tim_boru_settings');
      if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch (_) {}
    return { ...DEFAULT_SETTINGS };
  }

  public static save(): void {
    try {
      localStorage.setItem('tim_boru_settings', JSON.stringify(this.data));
    } catch (_) {}
  }

  public static reset(): void {
    this.data = { ...DEFAULT_SETTINGS };
    this.save();
  }
}
