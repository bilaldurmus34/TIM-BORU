import {
  Color3,
  Mesh,
  MeshBuilder,
  PBRMaterial,
  Scene,
  StandardMaterial,
  TransformNode,
  Vector3
} from '@babylonjs/core';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export interface DoorEntity {
  hinge: TransformNode;
  position: Vector3;
  isOpen: boolean;
}

export class InteractiveDoorsAndGlass {
  public doors: DoorEntity[] = [];
  private glassPanes = new Map<string, Mesh>();

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.spawnDoorsAndWindows();
  }

  private spawnDoorsAndWindows(): void {
    const doorMat = new PBRMaterial('tacticalDoorPBR', this.scene);
    doorMat.albedoColor = new Color3(0.32, 0.22, 0.14);
    doorMat.roughness = 0.7;

    const glassMat = new StandardMaterial('breakGlassMat', this.scene);
    glassMat.diffuseColor = new Color3(0.65, 0.85, 0.95);
    glassMat.alpha = 0.42;

    MARMARA_REGIONS.forEach((reg, rIdx) => {
      for (let i = 0; i < 3; i++) {
        const bx = reg.x + (i - 1) * 32;
        const bz = reg.z - 32;
        const by = this.world.getHeightAt(bx, bz);
        if (by < 0.2) continue;

        // Menteşeli Açılır Kapı (Bina ön girişi: z - 6)
        const hinge = new TransformNode(`doorHinge_${rIdx}_${i}`, this.scene);
        hinge.position.set(bx - 1.35, by, bz - 6);

        const panel = MeshBuilder.CreateBox(`doorPanel_${rIdx}_${i}`, { width: 2.6, height: 2.5, depth: 0.16 }, this.scene);
        panel.parent = hinge;
        panel.position.set(1.3, 1.25, 0);
        panel.material = doorMat;
        panel.isPickable = false;

        this.doors.push({ hinge, position: hinge.position.clone(), isOpen: false });

        // Kırılabilir Yan Pencere Camı
        const gId = `glass_${rIdx}_${i}`;
        const glass = MeshBuilder.CreateBox(gId, { width: 2.2, height: 1.5, depth: 0.08 }, this.scene);
        glass.position.set(bx + 3.6, by + 2.1, bz - 5.75);
        glass.material = glassMat;
        glass.isPickable = true;
        this.glassPanes.set(gId, glass);
      }
    });
  }

  public tryToggleNearbyDoor(playerPos: Vector3): boolean {
    const door = this.doors.find((d) => Vector3.Distance(d.position, playerPos) < 3.6);
    if (!door) return false;
    door.isOpen = !door.isOpen;
    door.hinge.rotation.y = door.isOpen ? Math.PI / 2 : 0;
    return true;
  }

  public hasNearbyDoor(playerPos: Vector3): boolean {
    return this.doors.some((d) => Vector3.Distance(d.position, playerPos) < 3.6);
  }

  public tryBreakGlass(meshName: string): boolean {
    const pane = this.glassPanes.get(meshName);
    if (!pane) return false;

    const pos = pane.position.clone();
    pane.dispose();
    this.glassPanes.delete(meshName);

    // Uçuşan cam kırıkları efekti
    for (let s = 0; s < 5; s++) {
      const shard = MeshBuilder.CreateBox(`shard_${s}`, { width: 0.25, height: 0.25, depth: 0.04 }, this.scene);
      shard.position.set(pos.x + (Math.random() - 0.5) * 1.4, pos.y + (Math.random() - 0.5), pos.z);
      shard.isPickable = false;
      setTimeout(() => shard.dispose(), 450);
    }
    return true;
  }
}
