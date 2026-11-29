import {
  ColorCurves,
  DefaultRenderingPipeline,
  MeshBuilder,
  Scene,
  SSAO2RenderingPipeline,
  UniversalCamera,
  Vector3,
  VolumetricLightScatteringPostProcess
} from '@babylonjs/core';

export class UltraHdShaders {
  private readonly pipeline: DefaultRenderingPipeline;
  private ssao: SSAO2RenderingPipeline | null = null;

  constructor(scene: Scene, camera: UniversalCamera, isMobile: boolean) {
    this.pipeline = new DefaultRenderingPipeline('ultraHdPipeline', true, scene, [camera]);
    this.pipeline.samples = isMobile ? 1 : 4;
    this.pipeline.fxaaEnabled = true;

    // 1. Doku Keskinleştirme (Sharpen)
    this.pipeline.sharpenEnabled = true;
    this.pipeline.sharpen.edgeAmount = 0.42;
    this.pipeline.sharpen.colorAmount = 0.9;

    // 2. Sinematik Bloom & ACES Filmic Renk Tonlaması
    this.pipeline.bloomEnabled = !isMobile;
    this.pipeline.bloomThreshold = 0.72;
    this.pipeline.bloomWeight = 0.34;
    this.pipeline.bloomKernel = 64;

    this.pipeline.imageProcessingEnabled = true;
    this.pipeline.imageProcessing.toneMappingEnabled = true;
    this.pipeline.imageProcessing.toneMappingType = 1;
    this.pipeline.imageProcessing.contrast = 1.24;
    this.pipeline.imageProcessing.exposure = 1.12;

    const curves = new ColorCurves();
    curves.globalSaturation = 20;
    curves.highlightsHue = 40;
    curves.highlightsSaturation = 16;
    curves.shadowsHue = 215;
    curves.shadowsSaturation = 14;
    this.pipeline.imageProcessing.colorCurvesEnabled = true;
    this.pipeline.imageProcessing.colorCurves = curves;

    // 3. Alan Derinliği (Dürbün ve uzak mesafe odaklaması)
    this.pipeline.depthOfFieldEnabled = !isMobile;
    this.pipeline.depthOfField.focalLength = 85;
    this.pipeline.depthOfField.fStop = 2.8;
    this.pipeline.depthOfField.focusDistance = 2800;

    // 4. Masaüstünde SSAO2 Temas Gölgeleri & Güneş Işık Huzmeleri
    if (!isMobile) {
      this.ssao = new SSAO2RenderingPipeline('ssao2', scene, { ssaoRatio: 0.5, blurRatio: 1.0 }, [camera]);
      this.ssao.totalStrength = 1.15;
      this.ssao.radius = 2.2;
      this.ssao.samples = 16;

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
    this.ssao?.dispose();
    this.pipeline.dispose();
  }
}
