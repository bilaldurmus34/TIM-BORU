import {
  Color3,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
  Vector3
} from '@babylonjs/core';
import { MarmaraWorld } from '../world/MarmaraWorld';

export interface ActiveGrenade {
  mesh: Mesh;
  vel: Vector3;
  timer: number;
}

export class TacticalMechanics {
  private grenades: ActiveGrenade[] = [];
  private airdropCrate: Mesh | null = null;
  private airdropSmoke: Mesh | null = null;
  private airdropTargetY = 0;
  public airdropAvailable = false;

  public redZoneCenter = new Vector3(-550, 0, -220);
  public redZoneRadius = 180;
  private bombTimer = 0;

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    setTimeout(() => this.spawnAirdrop(-1560, -140), 15000);
  }

  public spawnAirdrop(x: number, z: number): void {
    if (this.airdropCrate) this.airdropCrate.dispose();
    if (this.airdropSmoke) this.airdropSmoke.dispose();

    const groundY = Math.max(0.5, this.world.getHeightAt(x, z));
    this.airdropTargetY = groundY + 0.7;

    this.airdropCrate = MeshBuilder.CreateBox('airdropCrate', { width: 1.5, height: 1.4, depth: 1.5 }, this.scene);
    const mat = new StandardMaterial('crateMat', this.scene);
    mat.diffuseColor = new Color3(0.75, 0.15, 0.15);
    this.airdropCrate.material = mat;
    this.airdropCrate.position.set(x, groundY + 120, z);
    this.airdropCrate.isPickable = false;

    this.airdropSmoke = MeshBuilder.CreateCylinder('airdropSmoke', { diameter: 0.5, height: 35 }, this.scene);
    const sMat = new StandardMaterial('smokeMat', this.scene);
    sMat.emissiveColor = new Color3(0.9, 0.1, 0.1);
    sMat.alpha = 0.45;
    this.airdropSmoke.material = sMat;
    this.airdropSmoke.parent = this.airdropCrate;
    this.airdropSmoke.position.y = 18;
    this.airdropSmoke.isPickable = false;

    this.airdropAvailable = true;
  }

  public getAirdropPos(): Vector3 | null {
    return this.airdropCrate ? this.airdropCrate.position : null;
  }

  public collectAirdrop(): boolean {
    if (!this.airdropCrate || !this.airdropAvailable) return false;
    this.airdropAvailable = false;
    this.airdropCrate.dispose();
    this.airdropCrate = null;
    this.airdropSmoke = null;
    return true;
  }

  public throwGrenade(origin: Vector3, forwardDir: Vector3): void {
    const gMesh = MeshBuilder.CreateSphere('grenade', { diameter: 0.22 }, this.scene);
    const gMat = new StandardMaterial('gMat', this.scene);
    gMat.diffuseColor = new Color3(0.2, 0.28, 0.18);
    gMesh.material = gMat;
    gMesh.position.copyFrom(origin).addInPlace(forwardDir.scale(0.8));
    gMesh.isPickable = false;

    const vel = forwardDir.scale(18).add(new Vector3(0, 6.5, 0));
    this.grenades.push({ mesh: gMesh, vel, timer: 3.0 });
  }

  public update(dt: number, playerPos: Vector3, onDamagePlayer: (dmg: number) => void): void {
    if (this.airdropCrate && this.airdropCrate.position.y > this.airdropTargetY) {
      this.airdropCrate.position.y = Math.max(this.airdropTargetY, this.airdropCrate.position.y - 14 * dt);
    }

    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades.at(i)!;
      g.timer -= dt;
      g.vel.y -= 16 * dt;
      g.mesh.position.addInPlace(g.vel.scale(dt));

      const floorY = Math.max(-0.3, this.world.getHeightAt(g.mesh.position.x, g.mesh.position.z));
      if (g.mesh.position.y <= floorY) {
        g.mesh.position.y = floorY;
        g.vel.y *= -0.35;
        g.vel.x *= 0.6;
        g.vel.z *= 0.6;
      }

      if (g.timer <= 0) {
        this.triggerExplosion(g.mesh.position, playerPos, onDamagePlayer);
        g.mesh.dispose();
        this.grenades.splice(i, 1);
      }
    }

    this.bombTimer += dt;
    if (this.bombTimer >= 4.0) {
      this.bombTimer = 0;
      const dist = Math.hypot(playerPos.x - this.redZoneCenter.x, playerPos.z - this.redZoneCenter.z);
      if (dist < this.redZoneRadius) {
        const bx = playerPos.x + (Math.random() - 0.5) * 40;
        const bz = playerPos.z + (Math.random() - 0.5) * 40;
        const by = this.world.getHeightAt(bx, bz);
        this.triggerExplosion(new Vector3(bx, by, bz), playerPos, onDamagePlayer);
      }
    }
  }

  private triggerExplosion(pos: Vector3, playerPos: Vector3, onDamagePlayer: (dmg: number) => void): void {
    const blast = MeshBuilder.CreateSphere('blast', { diameter: 6 }, this.scene);
    blast.position.copyFrom(pos);
    const bMat = new StandardMaterial('blastMat', this.scene);
    bMat.emissiveColor = new Color3(1, 0.45, 0.05);
    bMat.alpha = 0.75;
    blast.material = bMat;
    blast.isPickable = false;
    setTimeout(() => blast.dispose(), 220);

    const d = Vector3.Distance(pos, playerPos);
    if (d < 9) onDamagePlayer(Math.round((9 - d) * 8));
  }
}
