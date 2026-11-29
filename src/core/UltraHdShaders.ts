import { DefaultRenderingPipeline, Scene, UniversalCamera } from '@babylonjs/core';

export class UltraHdShaders {
  private readonly pipeline: DefaultRenderingPipeline;

  constructor(scene: Scene, camera: UniversalCamera, _isMobile: boolean) {
    this.pipeline = new DefaultRenderingPipeline('ultraHdPipeline', false, scene, [camera]);
    this.pipeline.samples = 1;
    this.pipeline.fxaaEnabled = false;
    this.pipeline.sharpenEnabled = false;
    this.pipeline.bloomEnabled = false;

    this.pipeline.imageProcessingEnabled = true;
    this.pipeline.imageProcessing.toneMappingEnabled = true;
    this.pipeline.imageProcessing.toneMappingType = 1;
    this.pipeline.imageProcessing.contrast = 1.18;
    this.pipeline.imageProcessing.exposure = 1.08;
  }

  public dispose(): void {
    this.pipeline.dispose();
  }
}
