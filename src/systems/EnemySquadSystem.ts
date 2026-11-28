import {
  Color3,
  MeshBuilder,
  PBRMaterial,
  Scene,
  TransformNode,
  Vector3
} from '@babylonjs/core';
import { MARMARA_REGIONS, MarmaraWorld } from '../world/MarmaraWorld';

export interface EnemyBot {
  id: string;
  root: TransformNode;
  hp: number;
  fireCooldown: number;
}

export interface HitResult {
  hit: boolean;
  eliminated: boolean;
  isHeadshot: boolean;
  finalDamage: number;
  position?: Vector3;
}

export class EnemySquadSystem {
  public bots: EnemyBot[] = [];

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.spawnEnemies();
  }

  private spawnEnemies(): void {
    const enemyUniform = new PBRMaterial('enemyUniPBR', this.scene);
    enemyUniform.albedoColor = new Color3(0.42, 0.16, 0.16);
    enemyUniform.roughness = 0.8;

    const gearMat = new PBRMaterial('enemyGearPBR', this.scene);
    gearMat.albedoColor = new Color3(0.12, 0.12, 0.14);
    gearMat.roughness = 0.5;

    MARMARA_REGIONS.forEach((reg, idx) => {
      const ex = reg.x + 14;
      const ez = reg.z - 14;
      const ey = Math.max(0.2, this.world.getHeightAt(ex, ez));

      const root = new TransformNode(`enemyRoot_${idx}`, this.scene);
      root.position.set(ex, ey, ez);

      const body = MeshBuilder.CreateCylinder(`eBody_${idx}`, { diameterTop: 0.48, diameterBottom: 0.38, height: 1.35, tessellation: 12 }, this.scene);
      body.parent = root;
      body.position.y = 0.72;
      body.material = enemyUniform;
      body.name = `enemyBody_${idx}`;

      const head = MeshBuilder.CreateSphere(`eHead_${idx}`, { diameter: 0.32, segments: 12 }, this.scene);
      head.parent = root;
      head.position.y = 1.58;
      head.material = gearMat;
      head.name = `enemyHead_${idx}`;

      const gun = MeshBuilder.CreateBox(`eGun_${idx}`, { width: 0.06, height: 0.1, depth: 0.65 }, this.scene);
      gun.parent = root;
      gun.position.set(0.25, 1.15, 0.3);
      gun.material = gearMat;
      gun.name = `enemyBody_${idx}`;

      this.bots.push({
        id: String(idx),
        root,
        hp: 100,
        fireCooldown: 1.5
      });
    });
  }

  public damageEnemy(meshName: string, baseDmg: number): HitResult {
    const isHead = meshName.startsWith('enemyHead_');
    const isBody = meshName.startsWith('enemyBody_');
    if (!isHead && !isBody) return { hit: false, eliminated: false, isHeadshot: false, finalDamage: 0 };

    const botId = meshName.replace('enemyHead_', '').replace('enemyBody_', '');
    const bot = this.bots.find((b) => b.id === botId && b.hp > 0);
    if (!bot) return { hit: false, eliminated: false, isHeadshot: false, finalDamage: 0 };

    const finalDmg = Math.round(isHead ? baseDmg * 2.5 : baseDmg);
    const pos = bot.root.position.clone();
    bot.hp -= finalDmg;

    if (bot.hp <= 0) {
      bot.root.dispose();
      this.bots = this.bots.filter((b) => b.id !== botId);
      return { hit: true, eliminated: true, isHeadshot: isHead, finalDamage: finalDmg, position: pos };
    }
    return { hit: true, eliminated: false, isHeadshot: isHead, finalDamage: finalDmg, position: pos };
  }

  public update(dt: number, playerPos: Vector3, onPlayerHit: (dmg: number) => void): void {
    for (const bot of this.bots) {
      const dist = Vector3.Distance(bot.root.position, playerPos);
      if (dist > 140) continue;

      const toPlayer = playerPos.subtract(bot.root.position);
      toPlayer.y = 0;
      bot.root.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);

      if (dist > 18) {
        toPlayer.normalize();
        bot.root.position.addInPlace(toPlayer.scale(3.4 * dt));
        bot.root.position.y = Math.max(0.2, this.world.getHeightAt(bot.root.position.x, bot.root.position.z));
      }

      bot.fireCooldown -= dt;
      if (bot.fireCooldown <= 0 && dist < 85) {
        bot.fireCooldown = 1.6 + Math.random() * 0.8;
        const start = bot.root.position.add(new Vector3(0, 1.35, 0));
        const end = playerPos.add(new Vector3((Math.random() - 0.5) * 1.4, 1.2, (Math.random() - 0.5) * 1.4));
        const shotLine = MeshBuilder.CreateLines('enemyTracer', { points: [start, end] }, this.scene);
        shotLine.color = new Color3(1, 0.25, 0.15);
        setTimeout(() => shotLine.dispose(), 65);

        if (Math.random() < 0.45) onPlayerHit(8);
      }
    }
  }
}
