import {
  Color3,
  DirectionalLight,
  DynamicTexture,
  HemisphericLight,
  Mesh,
  MeshBuilder,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  Vector3
} from '@babylonjs/core';

export class RealisticAtmosphere {
  public readonly sunLight: DirectionalLight;
  public readonly shadowGenerator: ShadowGenerator;

  constructor(private readonly scene: Scene) {
    // 1. Atmosferik Gökyüzü Kubbesi (Ufuk çizgisi + Güneş parıltısı)
    const skyDome = MeshBuilder.CreateSphere('skyDome', { diameter: 6500, segments: 24 }, scene);
    skyDome.isPickable = false;

    const skyTex = new DynamicTexture('skyGrad', { width: 32, height: 256 }, scene, false);
    const ctx = skyTex.getContext();
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#1e3a5f');
    grad.addColorStop(0.45, '#4a7c9b');
    grad.addColorStop(0.75, '#b8d4e3');
    grad.addColorStop(1.0, '#e6d5b8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 256);
    skyTex.update();

    const skyMat = new StandardMaterial('skyMat', scene);
    skyMat.emissiveTexture = skyTex;
    skyMat.backFaceCulling = false;
    skyMat.disableLighting = true;
    skyDome.material = skyMat;

    // 2. Doğal Gökyüzü ve Zemin Yansıma Işığı
    const hemi = new HemisphericLight('hemiLight', new Vector3(0, 1, 0), scene);
    hemi.intensity = 0.55;
    hemi.diffuse = new Color3(0.85, 0.92, 1.0);
    hemi.groundColor = new Color3(0.28, 0.25, 0.2);

    // 3. Altın Saat Güneş Işığı ve Gerçek Zamanlı Gölgeler
    this.sunLight = new DirectionalLight('sunLight', new Vector3(-0.6, -1.0, 0.45), scene);
    this.sunLight.position = new Vector3(-1200, 450, -400);
    this.sunLight.intensity = 1.65;
    this.sunLight.diffuse = new Color3(1.0, 0.94, 0.84);

    this.shadowGenerator = new ShadowGenerator(2048, this.sunLight);
    this.shadowGenerator.useBlurExponentialShadowMap = true;
    this.shadowGenerator.blurKernel = 16;

    // 4. Atmosferik Derinlik Sisi
    scene.fogMode = Scene.FOGMODE_EXP2;
    scene.fogColor = new Color3(0.74, 0.83, 0.89);
    scene.fogDensity = 0.00055;
  }

  public addShadowCaster(mesh: Mesh): void {
    this.shadowGenerator.addShadowCaster(mesh, true);
  }
}
