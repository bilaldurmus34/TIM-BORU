import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, Vector3 } from '@babylonjs/core';

export interface FireZone {
  mesh: Mesh;
  position: Vector3;
  remainingSec: number;
}

export class ThrowablesAndTraps {
  public fireZones: FireZone[] = [];

  constructor(private readonly scene: Scene) {}

  public throwMolotov(origin: Vector3, forwardDir: Vector3): void {
    const pos = origin.add(forwardDir.scale(16));
    pos.y = Math.max(0.3, pos.y - 1.2);

    const fireDisc = MeshBuilder.CreateCylinder('molotovFire', { diameter: 7.5, height: 0.35, tessellation: 16 }, this.scene);
    fireDisc.position.copyFrom(pos);

    const mat = new StandardMaterial('fireZoneMat', this.scene);
    mat.emissiveColor = new Color3(1.0, 0.35, 0.05);
    mat.alpha = 0.72;
    fireDisc.material = mat;
    fireDisc.isPickable = false;

    this.fireZones.push({ mesh: fireDisc, position: pos, remainingSec: 8.0 });
  }

  public throwFlashbang(origin: Vector3, forwardDir: Vector3, onFlashScreen: () => void): void {
    const pos = origin.add(forwardDir.scale(14));
    const flash = MeshBuilder.CreateSphere('flashBang', { diameter: 8 }, this.scene);
    flash.position.copyFrom(pos);
    const mat = new StandardMaterial('flashBangMat', this.scene);
    mat.emissiveColor = new Color3(1, 1, 1);
    flash.material = mat;
    flash.isPickable = false;

    setTimeout(() => {
      flash.dispose();
      if (Vector3.Distance(origin, pos) < 16) onFlashScreen();
    }, 1200);
  }

  public update(dt: number, onBurnArea: (pos: Vector3, radius: number, dmg: number) => void): void {
    for (let i = this.fireZones.length - 1; i >= 0; i--) {
      const f = this.fireZones.at(i)!;
      f.remainingSec -= dt;
      onBurnArea(f.position, 4.2, 22 * dt);

      if (f.remainingSec <= 0) {
        f.mesh.dispose();
        this.fireZones.splice(i, 1);
      }
    }
  }
}
