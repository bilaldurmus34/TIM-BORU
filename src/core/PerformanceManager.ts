import { Engine, Scene, WebGPUEngine } from '@babylonjs/core';

export type QualityLevel = 'low' | 'medium' | 'high' | 'ultra';

export class PerformanceManager {
  public level: QualityLevel = 'medium';
  public viewRadius = 600;

  constructor(
    private readonly engine: Engine | WebGPUEngine,
    private readonly scene: Scene,
    isMobile: boolean
  ) {
    const cores = navigator.hardwareConcurrency || 4;
    const autoLevel: QualityLevel = isMobile || cores <= 4 ? 'low' : cores <= 6 ? 'medium' : 'high';
    this.setQuality(autoLevel);
  }

  public setQuality(level: QualityLevel): void {
    this.level = level;
    const scales: Record<QualityLevel, number> = { low: 1.5, medium: 1.15, high: 1.0, ultra: 0.85 };
    const ranges: Record<QualityLevel, number> = { low: 360, medium: 600, high: 900, ultra: 1300 };

    this.viewRadius = ranges[level];
    this.engine.setHardwareScalingLevel(scales[level]);
    this.scene.fogDensity = level === 'low' ? 0.0018 : 0.00085;
  }
}
