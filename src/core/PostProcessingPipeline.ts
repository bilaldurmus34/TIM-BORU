import { DefaultRenderingPipeline, Scene, UniversalCamera } from '@babylonjs/core';

export class PostProcessingPipeline {
  private readonly pipeline: DefaultRenderingPipeline;

  constructor(scene: Scene, camera: UniversalCamera, isMobile: boolean) {
    this.pipeline = new DefaultRenderingPipeline('timBoruPipeline', true, scene, [camera]);

    // 1. Keskin Kenar Yumuşatma (FXAA)
    this.pipeline.fxaaEnabled = true;

    // 2. Güneş, Namlu Alevi ve Patlama Parlaması (Bloom)
    this.pipeline.bloomEnabled = !isMobile;
    this.pipeline.bloomThreshold = 0.78;
    this.pipeline.bloomWeight = 0.28;
    this.pipeline.bloomKernel = 48;

    // 3. Sinematik Renk Tonlaması ve Kontrast
    this.pipeline.imageProcessingEnabled = true;
    this.pipeline.imageProcessing.toneMappingEnabled = true;
    this.pipeline.imageProcessing.toneMappingType = 1; // ACES Filmic
    this.pipeline.imageProcessing.contrast = 1.18;
    this.pipeline.imageProcessing.exposure = 1.08;

    // 4. Hafif Sinematik Kenar Derinliği (Vignette)
    this.pipeline.imageProcessing.vignetteEnabled = true;
    this.pipeline.imageProcessing.vignetteWeight = 1.4;
  }

  public dispose(): void {
    this.pipeline.dispose();
  }
}
