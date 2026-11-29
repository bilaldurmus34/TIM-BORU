import {
  Color3,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
  Vector3
} from '@babylonjs/core';

export class TacticalDroneAndSonar {
  private cooldown = 0;

  constructor(private readonly scene: Scene) {}

  public canScan(): boolean {
    return this.cooldown <= 0;
  }

  public getCooldownSec(): number {
    return Math.ceil(this.cooldown);
  }

  public triggerReconScan(playerPos: Vector3, enemyPositions: Vector3[]): number {
    if (this.cooldown > 0) return -1;
    this.cooldown = 18; // 18 saniye dolum süresi

    // Havaya yükselen keşif dronu modeli
    const drone = MeshBuilder.CreateCylinder('reconDrone', { diameter: 0.9, height: 0.25, tessellation: 10 }, this.scene);
    drone.position.set(playerPos.x, playerPos.y + 4, playerPos.z);
    const dMat = new StandardMaterial('droneMat', this.scene);
    dMat.emissiveColor = new Color3(0.2, 0.85, 1.0);
    drone.material = dMat;
    drone.isPickable = false;

    const riseTimer = setInterval(() => {
      drone.position.y += 1.4;
      drone.rotation.y += 0.3;
    }, 40);

    setTimeout(() => {
      clearInterval(riseTimer);
      drone.dispose();
    }, 2200);

    // 260m içindeki rakiplerin üzerine kırmızı termal halka koy
    const tagMat = new StandardMaterial('sonarTagMat', this.scene);
    tagMat.emissiveColor = new Color3(1.0, 0.15, 0.15);

    let detected = 0;
    const markers: Mesh[] = [];

    for (const ePos of enemyPositions) {
      if (Vector3.Distance(playerPos, ePos) <= 260) {
        detected++;
        const ring = MeshBuilder.CreateTorus('enemySonarRing', { diameter: 1.4, thickness: 0.14, tessellation: 14 }, this.scene);
        ring.position.set(ePos.x, ePos.y + 2.3, ePos.z);
        ring.material = tagMat;
        ring.isPickable = false;
        markers.push(ring);
      }
    }

    setTimeout(() => {
      for (const m of markers) m.dispose();
    }, 6500);

    return detected;
  }

  public update(dt: number): void {
    if (this.cooldown > 0) {
      this.cooldown = Math.max(0, this.cooldown - dt);
    }
  }
}
