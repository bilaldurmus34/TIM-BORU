import { Color3, MeshBuilder, Scene, StandardMaterial, Vector3 } from '@babylonjs/core';

export class FootstepAndShellFx {
  private readonly shellMat: StandardMaterial;
  private readonly dustMat: StandardMaterial;
  private readonly holeMat: StandardMaterial;
  private stepTimer = 0;

  constructor(private readonly scene: Scene) {
    this.shellMat = new StandardMaterial('brassShellMat', scene);
    this.shellMat.diffuseColor = new Color3(0.92, 0.74, 0.22);
    this.shellMat.emissiveColor = new Color3(0.35, 0.25, 0.05);

    this.dustMat = new StandardMaterial('footDustMat', scene);
    this.dustMat.diffuseColor = new Color3(0.65, 0.6, 0.52);
    this.dustMat.alpha = 0.35;

    this.holeMat = new StandardMaterial('bulletHoleMat', scene);
    this.holeMat.diffuseColor = new Color3(0.08, 0.08, 0.09);
  }

  public ejectShell(weaponOrigin: Vector3, rightDir: Vector3): void {
    const shell = MeshBuilder.CreateCylinder('brassShell', { diameter: 0.025, height: 0.08, tessellation: 6 }, this.scene);
    shell.position.copyFrom(weaponOrigin).addInPlace(rightDir.scale(0.25));
    shell.rotation.z = Math.PI / 3;
    shell.material = this.shellMat;
    shell.isPickable = false;

    const vel = rightDir.scale(2.4).add(new Vector3(0, 2.2, 0));
    const timer = setInterval(() => {
      vel.y -= 0.45;
      shell.position.addInPlace(vel.scale(0.05));
      shell.rotation.x += 0.4;
    }, 30);

    setTimeout(() => {
      clearInterval(timer);
      shell.dispose();
    }, 450);
  }

  public spawnBulletHole(hitPoint: Vector3): void {
    const hole = MeshBuilder.CreateSphere('bulletHole', { diameter: 0.14, segments: 6 }, this.scene);
    hole.position.copyFrom(hitPoint);
    hole.material = this.holeMat;
    hole.isPickable = false;
    setTimeout(() => hole.dispose(), 8000);
  }

  public updateFootDust(dt: number, playerPos: Vector3, speed: number): void {
    if (speed < 4.5) return;
    this.stepTimer += dt * speed;
    if (this.stepTimer < 2.8) return;
    this.stepTimer = 0;

    const puff = MeshBuilder.CreateSphere('dustPuff', { diameter: 0.45, segments: 6 }, this.scene);
    puff.position.set(playerPos.x, playerPos.y + 0.18, playerPos.z);
    puff.material = this.dustMat;
    puff.isPickable = false;
    setTimeout(() => puff.dispose(), 320);
  }
}
