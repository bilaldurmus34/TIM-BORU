import { Engine, Mesh, Scene, WebGPUEngine } from '@babylonjs/core';

export class PerformanceManager {
  public readonly viewRadius: number;

  constructor(engine: Engine | WebGPUEngine, scene: Scene, isMobile: boolean) {
    this.viewRadius = isMobile ? 550 : 950;

    // Ekran ölçeğini akıcı 120 FPS için optimize et
    engine.setHardwareScalingLevel(isMobile ? 1.35 : 1.15);

    scene.blockMaterialDirtyMechanism = true;
    scene.autoClear = false;
    scene.autoClearDepthAndStencil = true;

    setTimeout(() => {
      // Statik yapıları dondur ve tek Draw Call altında birleştir
      const roofs: Mesh[] = [];
      const roads: Mesh[] = [];

      scene.meshes.forEach((m) => {
        if (m.name.startsWith('bld_') || m.name.startsWith('sandbag_')) {
          m.freezeWorldMatrix();
          m.doNotSyncBoundingInfo = true;
        } else if (m.name.startsWith('rf_') && m instanceof Mesh) {
          roofs.push(m);
        } else if (m.name.startsWith('hw_') && m instanceof Mesh) {
          roads.push(m);
        }
      });

      if (roofs.length > 1) {
        const mergedRoofs = Mesh.MergeMeshes(roofs, true, true, undefined, false, false);
        if (mergedRoofs) {
          mergedRoofs.freezeWorldMatrix();
          mergedRoofs.isPickable = false;
        }
      }

      if (roads.length > 1) {
        const mergedRoads = Mesh.MergeMeshes(roads, true, true, undefined, false, false);
        if (mergedRoads) {
          mergedRoads.freezeWorldMatrix();
          mergedRoads.isPickable = false;
        }
      }
    }, 1200);
  }
}
