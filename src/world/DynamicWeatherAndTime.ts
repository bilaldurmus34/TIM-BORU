import { Color3, DirectionalLight, Scene } from '@babylonjs/core';

export type TimePreset = 'ÖĞLE GÜNEŞİ' | 'ALTIN SAAT (GÜN BATIMI)' | 'GECE OPERASYONU';

export class DynamicWeatherAndTime {
  private presetIndex = 0;
  private readonly presets = new Array<TimePreset>('ÖĞLE GÜNEŞİ', 'ALTIN SAAT (GÜN BATIMI)', 'GECE OPERASYONU');

  constructor(private readonly scene: Scene, private readonly sunLight: DirectionalLight) {}

  public cycleTimePreset(): TimePreset {
    this.presetIndex = (this.presetIndex + 1) % this.presets.length;
    const mode = this.presets.at(this.presetIndex)!;

    if (mode === 'ÖĞLE GÜNEŞİ') {
      this.sunLight.intensity = 1.65;
      this.sunLight.diffuse = new Color3(1.0, 0.96, 0.88);
      this.scene.fogColor = new Color3(0.72, 0.82, 0.88);
      this.scene.fogDensity = 0.00045;
    } else if (mode === 'ALTIN SAAT (GÜN BATIMI)') {
      this.sunLight.intensity = 1.45;
      this.sunLight.diffuse = new Color3(1.0, 0.62, 0.34);
      this.scene.fogColor = new Color3(0.86, 0.58, 0.42);
      this.scene.fogDensity = 0.00055;
    } else {
      // Gece Operasyonu (Sokak lambaları ve namlu parlamaları öne çıkar)
      this.sunLight.intensity = 0.32;
      this.sunLight.diffuse = new Color3(0.35, 0.48, 0.72);
      this.scene.fogColor = new Color3(0.06, 0.09, 0.15);
      this.scene.fogDensity = 0.00075;
    }
    return mode;
  }
}
