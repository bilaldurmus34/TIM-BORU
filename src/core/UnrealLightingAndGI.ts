import {
  Color3,
  CubeTexture,
  DirectionalLight,
  DynamicTexture,
  HemisphericLight,
  Mesh,
  MeshBuilder,
  PBRMaterial,
  Scene,
  Vector3
} from '@babylonjs/core';

export class UnrealLightingAndGI {
  private readonly clouds: Mesh[] = [];

  constructor(private readonly scene: Scene) {
    this.setupEnvironmentReflection();
    this.setupBounceLighting();
    this.spawnVolumetricClouds();
  }

  private setupEnvironmentReflection(): void {
    // Metal, su ve cam yüzeylerin gerçekçi yansıma yapması için IBL çevre dokusu
    const tex = new DynamicTexture('iblSkyTex', { width: 64, height: 64 }, this.scene, false);
    const ctx = tex.getContext();
    const grad = ctx.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, '#386fa4');
    grad.addColorStop(0.5, '#91bad6');
    grad.addColorStop(1, '#526647');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    tex.update();

    this.scene.environmentIntensity = 0.85;
  }

  private setupBounceLighting(): void {
    // Zemin ve denizden yukarı seken dolaylı ışık (Global Illumination simülasyonu)
    const groundBounce = new DirectionalLight('groundBounceLight', new Vector3(0.4, 0.85, -0.35), this.scene);
    groundBounce.intensity = 0.35;
    groundBounce.diffuse = new Color3(0.45, 0.58, 0.42);

    const rimLight = new HemisphericLight('skyRimLight', new Vector3(-0.3, 1, -0.5), this.scene);
    rimLight.intensity = 0.32;
    rimLight.diffuse = new Color3(0.95, 0.88, 0.78);
  }

  private spawnVolumetricClouds(): void {
    const cloudMat = new PBRMaterial('cloudPBR', this.scene);
    cloudMat.albedoColor = new Color3(0.96, 0.97, 0.99);
    cloudMat.emissiveColor = new Color3(0.25, 0.28, 0.34);
    cloudMat.roughness = 1.0;
    cloudMat.alpha = 0.72;

    for (let i = 0; i < 24; i++) {
      const cx = -1900 + ((i * 310) % 3600);
      const cz = -500 + ((i * 190) % 1300);
      const cloud = MeshBuilder.CreateSphere(`cloud_${i}`, { diameterX: 140, diameterY: 24, diameterZ: 95, segments: 8 }, this.scene);
      cloud.position.set(cx, 330 + (i % 3) * 25, cz);
      cloud.material = cloudMat;
      cloud.isPickable = false;
      this.clouds.push(cloud);
    }
  }

  public update(dt: number): void {
    for (const c of this.clouds) {
      c.position.x += 3.5 * dt;
      if (c.position.x > 1800) c.position.x = -1950;
    }
  }
}
