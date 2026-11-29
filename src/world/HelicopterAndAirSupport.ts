import { Color3, Mesh, MeshBuilder, PBRMaterial, Scene, TransformNode, Vector3 } from '@babylonjs/core';
import { MarmaraWorld } from './MarmaraWorld';

export interface HelicopterEntity {
  name: string;
  root: TransformNode;
  rotor: Mesh;
  altitude: number;
}

export class HelicopterAndAirSupport {
  public choppers: HelicopterEntity[] = [];
  public activeChopper: HelicopterEntity | null = null;

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.spawnChoppers();
  }

  private spawnChoppers(): void {
    const bodyMat = new PBRMaterial('heliBodyPBR', this.scene);
    bodyMat.albedoColor = new Color3(0.16, 0.21, 0.15);
    bodyMat.metallic = 0.6;
    bodyMat.roughness = 0.4;

    const spots = [
      { name: 'T129 ATAK Helikopteri', x: -1572, z: -155 },
      { name: 'Skorsky Genel Maksat Helikopteri', x: -340, z: -445 }
    ];

    spots.forEach((s, idx) => {
      const gy = Math.max(0.5, this.world.getHeightAt(s.x, s.z));
      const root = new TransformNode(`heliRoot_${idx}`, this.scene);
      root.position.set(s.x, gy + 1.2, s.z);

      const hull = MeshBuilder.CreateBox(`heliHull_${idx}`, { width: 1.8, height: 1.5, depth: 5.2 }, this.scene);
      hull.parent = root;
      hull.material = bodyMat;

      const tail = MeshBuilder.CreateBox(`heliTail_${idx}`, { width: 0.45, height: 0.5, depth: 3.6 }, this.scene);
      tail.parent = root;
      tail.position.set(0, 0.35, -3.8);
      tail.material = bodyMat;

      const rotor = MeshBuilder.CreateBox(`heliRotor_${idx}`, { width: 7.4, height: 0.08, depth: 0.35 }, this.scene);
      rotor.parent = root;
      rotor.position.y = 1.05;
      rotor.material = bodyMat;

      this.choppers.push({ name: s.name, root, rotor, altitude: gy + 1.2 });
    });
  }

  public update(dt: number, moveZ: number, moveX: number, ascend: boolean, descend: boolean): void {
    for (const c of this.choppers) {
      if (c === this.activeChopper) {
        c.rotor.rotation.y += 18 * dt;
        c.root.rotation.y += moveX * 1.6 * dt;

        const fwd = new Vector3(Math.sin(c.root.rotation.y), 0, Math.cos(c.root.rotation.y));
        c.root.position.addInPlace(fwd.scale(moveZ * 34 * dt));

        if (ascend) c.root.position.y += 14 * dt;
        if (descend) c.root.position.y -= 14 * dt;

        const minY = Math.max(0.5, this.world.getHeightAt(c.root.position.x, c.root.position.z) + 1.2);
        if (c.root.position.y < minY) c.root.position.y = minY;
      }
    }
  }
}
