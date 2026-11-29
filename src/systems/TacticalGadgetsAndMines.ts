import { Color3, Mesh, MeshBuilder, PBRMaterial, Scene, StandardMaterial, Vector3 } from '@babylonjs/core';

export interface MineEntity {
  mesh: Mesh;
  position: Vector3;
}

export class TacticalGadgetsAndMines {
  public mines: MineEntity[] = [];

  constructor(private readonly scene: Scene) {}

  public plantProximityMine(pos: Vector3): void {
    const mine = MeshBuilder.CreateCylinder('proxMine', { diameter: 0.45, height: 0.12, tessellation: 10 }, this.scene);
    mine.position.set(pos.x, pos.y + 0.08, pos.z);
    const mat = new StandardMaterial('mineMat', this.scene);
    mat.emissiveColor = new Color3(0.95, 0.2, 0.1);
    mine.material = mat;
    mine.isPickable = false;

    this.mines.push({ mesh: mine, position: mine.position.clone() });
  }

  public deployPortableShield(playerPos: Vector3, yaw: number): void {
    const forward = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const shieldPos = playerPos.add(forward.scale(2.2));

    const shield = MeshBuilder.CreateBox('portShield', { width: 2.8, height: 1.35, depth: 0.25 }, this.scene);
    shield.position.set(shieldPos.x, playerPos.y + 0.68, shieldPos.z);
    shield.rotation.y = yaw;

    const mat = new PBRMaterial('shieldPBR', this.scene);
    mat.albedoColor = new Color3(0.18, 0.24, 0.28);
    mat.metallic = 0.85;
    mat.roughness = 0.35;
    shield.material = mat;

    setTimeout(() => shield.dispose(), 25000);
  }

  public checkDetonations(enemyPositions: Vector3[], onDetonate: (pos: Vector3) => void): void {
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const m = this.mines.at(i)!;
      const triggered = enemyPositions.some((ep) => Vector3.Distance(ep, m.position) < 2.6);
      if (triggered) {
        const pos = m.position.clone();
        m.mesh.dispose();
        this.mines.splice(i, 1);
        onDetonate(pos);
      }
    }
  }
}
