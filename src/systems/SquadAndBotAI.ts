import { Color3, MeshBuilder, PBRMaterial, Scene, TransformNode, Vector3 } from '@babylonjs/core';
import { MarmaraWorld } from '../world/MarmaraWorld';

export class SquadAndBotAI {
  public readonly allyRoot: TransformNode;
  private fireTimer = 0;

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.allyRoot = new TransformNode('allySquadRoot', scene);
    this.allyRoot.position.set(-1596, 1, -176);

    const allyMat = new PBRMaterial('allyPBR', scene);
    allyMat.albedoColor = new Color3(0.16, 0.36, 0.54);
    allyMat.roughness = 0.7;

    const body = MeshBuilder.CreateCylinder('allyBody', { diameterTop: 0.46, diameterBottom: 0.36, height: 1.4, tessellation: 12 }, scene);
    body.parent = this.allyRoot;
    body.position.y = 0.75;
    body.material = allyMat;

    const head = MeshBuilder.CreateSphere('allyHead', { diameter: 0.3 }, scene);
    head.parent = this.allyRoot;
    head.position.y = 1.62;
    head.material = allyMat;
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

    // Oyuncuyu 4 metre geriden takip et
    const targetFollow = playerPos.add(new Vector3(-3.2, 0, -2.5));
    const diff = targetFollow.subtract(this.allyRoot.position);
    diff.y = 0;

    if (diff.length() > 2.2) {
      diff.normalize();
      this.allyRoot.position.addInPlace(diff.scale(6.2 * dt));
      this.allyRoot.rotation.y = Math.atan2(diff.x, diff.z);
    }
    this.allyRoot.position.y = Math.max(0.2, this.world.getHeightAt(this.allyRoot.position.x, this.allyRoot.position.z));

    // Yakındaki düşmana ateş desteği ver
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
