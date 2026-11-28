import {
  AbstractMesh,
  Color3,
  MeshBuilder,
  Scene,
  SceneLoader,
  TransformNode,
  Vector3
} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { MARMARA_REGIONS, MarmaraWorld } from '../world/MarmaraWorld';

const SOLDIER_GLB_BASE = 'https://githubusercontent.com';

export interface EnemyBot {
  id: string;
  root: TransformNode;
  hp: number;
  fireCooldown: number;
}

export class EnemySquadSystem {
  public bots: EnemyBot[] = [];

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.spawnEnemies();
  }

  private async spawnEnemies(): Promise<void> {
    const res = await SceneLoader.ImportMeshAsync('', SOLDIER_GLB_BASE, 'Soldier.glb', this.scene);
    const template = res.meshes.at(0);
    if (!template) return;
    template.setEnabled(false);

    MARMARA_REGIONS.forEach((reg, idx) => {
      const ex = reg.x + 14;
      const ez = reg.z - 14;
      const ey = Math.max(0.2, this.world.getHeightAt(ex, ez));

      const root = new TransformNode(`enemyRoot_${idx}`, this.scene);
      root.position.set(ex, ey, ez);

      const clone = template.clone(`enemyModel_${idx}`, root);
      if (clone) {
        clone.setEnabled(true);
        clone.scaling = new Vector3(1.05, 1.05, 1.05);
        clone.rotationQuaternion = null;
        clone.rotation.y = Math.PI;
        clone.getChildMeshes().forEach((m: AbstractMesh) => {
          m.isPickable = true;
          m.name = `enemyHit_${idx}`;
        });
      }

      const hitbox = MeshBuilder.CreateBox(`enemyHit_${idx}`, { width: 0.9, height: 1.85, depth: 0.9 }, this.scene);
      hitbox.parent = root;
      hitbox.position.y = 0.92;
      hitbox.visibility = 0;
      hitbox.isPickable = true;

      this.bots.push({
        id: `enemyHit_${idx}`,
        root,
        hp: 100,
        fireCooldown: 1.5
      });
    });
  }

  public damageEnemy(meshName: string, dmg: number): boolean {
    const bot = this.bots.find((b) => b.id === meshName && b.hp > 0);
    if (!bot) return false;

    bot.hp -= dmg;
    if (bot.hp <= 0) {
      bot.root.dispose();
      this.bots = this.bots.filter((b) => b.id !== meshName);
      return true;
    }
    return false;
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
