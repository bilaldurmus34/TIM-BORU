import { Scene, SceneLoader, TransformNode, Vector3 } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

export class RealisticWeapons3D {
  public readonly root: TransformNode;
  private readonly weaponNodes: (TransformNode | null)[] = [null, null, null];

  constructor(private readonly scene: Scene) {
    this.root = new TransformNode('detailedWeaponHolder', scene);
    this.loadAllWeapons();
  }

  private async loadAllWeapons(): Promise<void> {
    const files = [
      'weapons_mpt_76_rifle.glb',
      'weapons_mp5_smg.glb',
      'weapons_jng90_sniper_rifle.glb'
    ];

    for (let i = 0; i < files.length; i++) {
      const file = files.at(i)!;
      for (const base of ['./models/', './models/glg/']) {
        try {
          const res = await SceneLoader.ImportMeshAsync('', base, file, this.scene);
          const model = res.meshes.at(0);
          if (!model) continue;

          model.parent = this.root;
          model.position = Vector3.Zero();
          model.rotationQuaternion = null;
          // Namluyu tam ileri (+Z) yönüne çevir
          model.rotation.x = -Math.PI / 2;
          model.rotation.y = -Math.PI / 2;

          model.computeWorldMatrix(true);
          const b = model.getHierarchyBoundingVectors(true);
          const maxLen = Math.max(0.1, b.max.x - b.min.x, b.max.z - b.min.z);
          const targetLen = i === 2 ? 1.15 : i === 1 ? 0.62 : 0.88;
          const s = targetLen / maxLen;
          model.scaling = new Vector3(s, s, s);

          res.meshes.forEach((m) => (m.isPickable = false));
          model.setEnabled(i === 0);
          this.weaponNodes[i] = model;
          break;
        } catch {}
      }
    }
  }

  public setActiveWeapon(idx: number): void {
    this.weaponNodes.forEach((node, i) => node?.setEnabled(i === idx));
  }
}
