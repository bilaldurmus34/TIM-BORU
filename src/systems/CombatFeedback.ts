import {
  Color3,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
  Vector3
} from '@babylonjs/core';

export interface DeathCrate {
  id: string;
  mesh: Mesh;
  ammo: number;
  heal: number;
}

export class CombatFeedback {
  public deathCrates: DeathCrate[] = [];

  constructor(private readonly scene: Scene) {}

  public spawnHitSpark(pos: Vector3): void {
    const spark = MeshBuilder.CreateSphere('hitSpark', { diameter: 0.35 }, this.scene);
    spark.position.copyFrom(pos).addInPlace(new Vector3(0, 1.2, 0));
    const mat = new StandardMaterial('sparkMat', this.scene);
    mat.emissiveColor = new Color3(1, 0.2, 0.1);
    spark.material = mat;
    spark.isPickable = false;
    setTimeout(() => spark.dispose(), 140);
  }

  public spawnDeathCrate(pos: Vector3): void {
    const id = `dcrate_${Date.now()}_${Math.random()}`;
    const box = MeshBuilder.CreateBox(id, { width: 1.0, height: 0.55, depth: 0.7 }, this.scene);
    box.position.set(pos.x, pos.y + 0.3, pos.z);

    const mat = new StandardMaterial('dcrateMat', this.scene);
    mat.diffuseColor = new Color3(0.35, 0.22, 0.12);
    mat.emissiveColor = new Color3(0.25, 0.65, 0.2);
    box.material = mat;
    box.isPickable = false;

    this.deathCrates.push({ id, mesh: box, ammo: 45, heal: 40 });
  }

  public collectCrate(index: number): DeathCrate | null {
    const crate = this.deathCrates.at(index);
    if (!crate) return null;
    crate.mesh.dispose();
    this.deathCrates.splice(index, 1);
    return crate;
  }
}
