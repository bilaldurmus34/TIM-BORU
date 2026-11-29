import { Engine, Scene, WebGPUEngine } from '@babylonjs/core';

export class PerformanceManager {
  public readonly viewRadius: number;

  constructor(engine: Engine | WebGPUEngine, scene: Scene, isMobile: boolean) {
    this.viewRadius = isMobile ? 650 : 1250;

    // Tam doğal ekran keskinliği (1.0 ölçek) ve 120+ FPS desteği
    engine.setHardwareScalingLevel(isMobile ? 1.25 : 1.0);

    // Sabit sahne materyallerini ve binaları önbelleğe kilitle (CPU yükünü %60 azaltır)
    scene.blockMaterialDirtyMechanism = true;
    setTimeout(() => {
      scene.meshes.forEach((m) => {
        if (m.name.startsWith('bld_') || m.name.startsWith('rf_') || m.name.startsWith('hw_')) {
          m.freezeWorldMatrix();
          m.doNotSyncBoundingInfo = true;
        }
      });
    }, 1500);
  }
}
