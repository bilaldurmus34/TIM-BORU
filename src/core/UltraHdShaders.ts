import {
  ColorCurves,
  DefaultRenderingPipeline,
  Scene,
  UniversalCamera
} from '@babylonjs/core';

export class UltraHdShaders {
  private readonly pipeline: DefaultRenderingPipeline;

  constructor(scene: Scene, camera: UniversalCamera, isMobile: boolean) {
    this.pipeline = new DefaultRenderingPipeline('ultraHdPipeline', false, scene, [camera]);
    this.pipeline.samples = 1;
    this.pipeline.fxaaEnabled = true;

    this.pipeline.sharpenEnabled = !isMobile;
    this.pipeline.sharpen.edgeAmount = 0.25;
    this.pipeline.sharpen.colorAmount = 0.85;

    this.pipeline.bloomEnabled = !isMobile;
    this.pipeline.bloomThreshold = 0.8;
    this.pipeline.bloomWeight = 0.22;
    this.pipeline.bloomKernel = 32;

    this.pipeline.imageProcessingEnabled = true;
    this.pipeline.imageProcessing.toneMappingEnabled = true;
    this.pipeline.imageProcessing.toneMappingType = 1;
    this.pipeline.imageProcessing.contrast = 1.2;
    this.pipeline.imageProcessing.exposure = 1.1;

    const curves = new ColorCurves();
    curves.globalSaturation = 18;
    this.pipeline.imageProcessing.colorCurvesEnabled = true;
    this.pipeline.imageProcessing.colorCurves = curves;
  }

  public dispose(): void {
    this.pipeline.dispose();
  }
}
