import {
  AbstractMesh,
  Color3,
  DirectionalLight,
  DynamicTexture,
  HemisphericLight,
  MeshBuilder,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  Vector3
} from '@babylonjs/core';

export class RealisticAtmosphere {
  public readonly sunLight: DirectionalLight;
  public readonly shadowGenerator: ShadowGenerator;

  constructor(scene: Scene) {
    const skyDome = MeshBuilder.CreateSphere('skyDome', { diameter: 5000, segments: 24 }, scene);
    skyDome.isPickable = false;
    skyDome.infiniteDistance = true;

    const skyTex = new DynamicTexture('skyGrad', { width: 32, height: 256 }, scene, false);
    const ctx = skyTex.getContext();
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#162d4d');
    grad.addColorStop(0.42, '#427394');
    grad.addColorStop(0.72, '#9ec3d8');
    grad.addColorStop(1.0, '#dce3de');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 256);
    skyTex.update();

    const skyMat = new StandardMaterial('skyMat', scene);
    skyMat.emissiveTexture = skyTex;
    skyMat.backFaceCulling = false;
    skyMat.disableLighting = true;
    skyDome.material = skyMat;

    const hemi = new HemisphericLight('hemiLight', new Vector3(0, 1, 0), scene);
    hemi.intensity = 0.58;
    hemi.diffuse = new Color3(0.88, 0.94, 1.0);
    hemi.groundColor = new Color3(0.26, 0.24, 0.2);

    this.sunLight = new DirectionalLight('sunLight', new Vector3(-0.6, -1.0, 0.45), scene);
    this.sunLight.position = new Vector3(-1200, 450, -400);
    this.sunLight.intensity = 1.75;
    this.sunLight.diffuse = new Color3(1.0, 0.95, 0.86);

    // Yüksek Çözünürlüklü PCF Yumuşak Gölgeler
    this.shadowGenerator = new ShadowGenerator(2048, this.sunLight);
    this.shadowGenerator.usePercentageCloserFiltering = true;
    this.shadowGenerator.filteringQuality = ShadowGenerator.QUALITY_HIGH;
    this.shadowGenerator.bias = 0.0005;

    scene.fogMode = Scene.FOGMODE_EXP2;
    scene.fogColor = new Color3(0.72, 0.82, 0.88);
    scene.fogDensity = 0.00042;
  }

  public addShadowCaster(mesh: AbstractMesh): void {
    this.shadowGenerator.addShadowCaster(mesh, true);
  }
}
