import { Vector3 } from '@babylonjs/core';

export class ServerAuthorityContract {
  private lastPos = new Vector3(-1850, 256, -150);
  private lastTickMs = performance.now();

  public validateMove(nextPos: Vector3, maxSpeed: number): boolean {
    const now = performance.now();
    const dt = Math.max(0.016, (now - this.lastTickMs) / 1000);
    const dist = Vector3.Distance(this.lastPos, nextPos);
    this.lastPos.copyFrom(nextPos);
    this.lastTickMs = now;
    return dist <= maxSpeed * dt * 2.5 + 3.0;
  }

  public validateHit(shooter: Vector3, target: Vector3, range: number, dmg: number): boolean {
    if (dmg <= 0 || dmg > 220) return false;
    return Vector3.Distance(shooter, target) <= range;
  }

  public validateLoot(player: Vector3, loot: Vector3): boolean {
    return Vector3.Distance(player, loot) <= 5.0;
  }
}
