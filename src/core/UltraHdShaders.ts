import {
  ColorCurves,
  DefaultRenderingPipeline,
  MeshBuilder,
  Scene,
  UniversalCamera,
  Vector3,
  VolumetricLightScatteringPostProcess
} from '@babylonjs/core';

export class UltraHdShaders {
  private readonly pipeline: DefaultRenderingPipeline;

  constructor(scene: Scene, camera: UniversalCamera, isMobile: boolean) {
    this.pipeline = new DefaultRenderingPipeline('ultraHdPipeline', true, scene, [camera]);
    this.pipeline.samples = isMobile ? 1 : 4; // 4x MSAA Kenar Yumuşatma
    this.pipeline.fxaaEnabled = true;

    // 1. Ultra HD Doku Keskinleştirme (Sharpen)
    this.pipeline.sharpenEnabled = true;
    this.pipeline.sharpen.edgeAmount = 0.35;
    this.pipeline.sharpen.colorAmount = 0.85;

    // 2. Sinematik Bloom & Renk Eğrileri
    this.pipeline.bloomEnabled = !isMobile;
    this.pipeline.bloomThreshold = 0.72;
    this.pipeline.bloomWeight = 0.32;
    this.pipeline.bloomKernel = 64;

    this.pipeline.imageProcessingEnabled = true;
    this.pipeline.imageProcessing.toneMappingEnabled = true;
    this.pipeline.imageProcessing.toneMappingType = 1; // ACES Filmic
    this.pipeline.imageProcessing.contrast = 1.22;
    this.pipeline.imageProcessing.exposure = 1.1;

    const curves = new ColorCurves();
    curves.globalSaturation = 18;
    curves.highlightsHue = 40;
    curves.highlightsSaturation = 15;
    curves.shadowsHue = 215;
    curves.shadowsSaturation = 12;
    this.pipeline.imageProcessing.colorCurvesEnabled = true;
    this.pipeline.imageProcessing.colorCurves = curves;

    // 3. Masaüstünde Güneş Işık Huzmeleri (Volumetric God Rays)
    if (!isMobile) {
      const sunDisc = MeshBuilder.CreateSphere('sunDisc', { diameter: 90, segments: 12 }, scene);
      sunDisc.position = new Vector3(-2200, 950, 800);
      sunDisc.isPickable = false;

      const vls = new VolumetricLightScatteringPostProcess(
        'godRays',
        1.0,
        camera,
        sunDisc,
        60,
        1,
        scene.getEngine(),
        false
      );
      vls.exposure = 0.18;
      vls.decay = 0.968;
      vls.weight = 0.42;
    }
  }

  public dispose(): void {
    this.pipeline.dispose();
  }
}
