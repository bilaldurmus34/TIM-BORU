import { Color3, DynamicTexture, PBRMaterial, Scene } from '@babylonjs/core';

export class NextGenMaterialFactory {
  public static createDetailedTerrainPBR(scene: Scene): PBRMaterial {
    const mat = new PBRMaterial('nextGenTerrainPBR', scene);
    mat.albedoColor = new Color3(0.24, 0.34, 0.21);
    mat.bumpTexture = this.generateProceduralBump(scene, 'terrainBump', 256, 22);
    mat.bumpTexture.level = 1.4;
    mat.metallicTexture = this.generateRoughnessMap(scene, 'terrainRough', 128, 210);
    mat.useRoughnessFromMetallicTextureGreen = true;
    mat.metallic = 0.0;
    mat.roughness = 0.94;
    return mat;
  }

  public static createDetailedConcretePBR(scene: Scene): PBRMaterial {
    const mat = new PBRMaterial('nextGenConcretePBR', scene);
    mat.albedoColor = new Color3(0.68, 0.66, 0.62);
    mat.bumpTexture = this.generateProceduralBump(scene, 'concreteBump', 256, 14);
    mat.bumpTexture.level = 0.85;
    mat.metallic = 0.08;
    mat.roughness = 0.76;
    return mat;
  }

  private static generateProceduralBump(scene: Scene, name: string, size: number, contrast: number): DynamicTexture {
    const tex = new DynamicTexture(name, { width: size, height: size }, scene, true);
    const ctx = tex.getContext();
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 4500; i++) {
      const x = (i * 73) % size;
      const y = (i * 139) % size;
      const shade = 128 + ((i % 3) - 1) * contrast;
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, y, 2, 2);
    }
    tex.uScale = 16;
    tex.vScale = 16;
    tex.update();
    return tex;
  }

  private static generateRoughnessMap(scene: Scene, name: string, size: number, baseVal: number): DynamicTexture {
    const tex = new DynamicTexture(name, { width: size, height: size }, scene, true);
    const ctx = tex.getContext();
    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 4) {
        const v = Math.min(255, Math.max(140, baseVal + (((x * y) % 40) - 20)));
        ctx.fillStyle = `rgb(0,${v},0)`;
        ctx.fillRect(x, y, 4, 4);
      }
    }
    tex.uScale = 12;
    tex.vScale = 12;
    tex.update();
    return tex;
  }
}
