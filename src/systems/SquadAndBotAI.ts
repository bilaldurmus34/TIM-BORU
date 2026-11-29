import { Color3, MeshBuilder, Scene, SceneLoader, TransformNode, Vector3 } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { MarmaraWorld } from '../world/MarmaraWorld';

export class SquadAndBotAI {
  public readonly allyRoot: TransformNode;
  private fireTimer = 0;

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.allyRoot = new TransformNode('allySquadRoot', scene);
    this.allyRoot.position.set(-1596, 1, -176);
    this.loadAllyModel();
  }

   private async loadAllyModel(): Promise<void> {
    for (const base of ['./models/', './models/glg/']) {
      try {
        const res = await SceneLoader.ImportMeshAsync('', base, 'characters_tactical_soldier_blockout.glb', this.scene);
        const model = res.meshes.at(0);
        if (!model) continue;
        model.parent = this.allyRoot;
        model.rotationQuaternion = null;
        model.rotation.x = -Math.PI / 2;
        model.computeWorldMatrix(true);
        const b = model.getHierarchyBoundingVectors(true);
        const s = 1.8 / Math.max(0.1, b.max.y - b.min.y);
        model.scaling = new Vector3(s, s, s);
        model.position = new Vector3(0, 0.9, 0);
        res.meshes.forEach((m) => (m.isPickable = false));
        return;
      } catch {}
    }
  }


  public update(
    dt: number,
    playerPos: Vector3,
    isLanded: boolean,
    nearestEnemyPos: Vector3 | null,
    onAllyShootEnemy: (dmg: number) => void
  ): void {
    this.allyRoot.setEnabled(isLanded);
    if (!isLanded) return;

    const targetFollow = playerPos.add(new Vector3(-3.2, 0, -2.5));
    const diff = targetFollow.subtract(this.allyRoot.position);
    diff.y = 0;

    if (diff.length() > 2.2) {
      diff.normalize();
      this.allyRoot.position.addInPlace(diff.scale(6.2 * dt));
      this.allyRoot.rotation.y = Math.atan2(diff.x, diff.z);
    }
    this.allyRoot.position.y = Math.max(0.2, this.world.getHeightAt(this.allyRoot.position.x, this.allyRoot.position.z));

    if (nearestEnemyPos && Vector3.Distance(this.allyRoot.position, nearestEnemyPos) < 75) {
      this.fireTimer += dt;
      if (this.fireTimer >= 1.4) {
        this.fireTimer = 0;
        const start = this.allyRoot.position.add(new Vector3(0, 1.35, 0));
        const line = MeshBuilder.CreateLines('allyTracer', { points: [start, nearestEnemyPos.add(new Vector3(0, 1.2, 0))] }, this.scene);
        line.color = new Color3(0.25, 0.85, 1.0);
        setTimeout(() => line.dispose(), 60);
        onAllyShootEnemy(18);
      }
    }
  }
}
