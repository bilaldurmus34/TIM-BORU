import {
  Color3,
  Mesh,
  MeshBuilder,
  PBRMaterial,
  Scene,
  StandardMaterial,
  TransformNode
} from '@babylonjs/core';
import { MarmaraWorld } from './MarmaraWorld';

interface TrafficCar {
  mesh: Mesh;
  dir: number;
  speed: number;
}

interface BirdFlock {
  root: TransformNode;
  leftWing: Mesh;
  rightWing: Mesh;
  phase: number;
}

export class LivingWorldTrafficAndBirds {
  private readonly bridgeCars: TrafficCar[] = [];
  private readonly birds: BirdFlock[] = [];
  private time = 0;

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.spawnBridgeCars();
    this.spawnFlyingBirds();
    this.spawnGrassAndTrees();
  }

  private spawnBridgeCars(): void {
    const colors = [
      new Color3(0.85, 0.85, 0.88),
      new Color3(0.15, 0.18, 0.22),
      new Color3(0.75, 0.16, 0.16),
      new Color3(0.18, 0.38, 0.65)
    ];

    const lightMat = new StandardMaterial('carLightMat', this.scene);
    lightMat.emissiveColor = new Color3(1.0, 0.95, 0.75);

    const bridgeZs = new Array<number>(115, 420);
    bridgeZs.forEach((bz, bIdx) => {
      for (let i = 0; i < 6; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        const laneZ = bz + (dir === 1 ? -3.2 : 3.2);
        const startX = -1750 + i * 35;

        const carMat = new PBRMaterial(`tCarMat_${bIdx}_${i}`, this.scene);
        carMat.albedoColor = colors.at(i % colors.length)!;
        carMat.metallic = 0.65;
        carMat.roughness = 0.3;

        const car = MeshBuilder.CreateBox(`bridgeCar_${bIdx}_${i}`, { width: 4.0, height: 1.35, depth: 1.85 }, this.scene);
        car.position.set(startX, 14.7, laneZ);
        car.material = carMat;
        car.isPickable = false;

        const hl = MeshBuilder.CreateBox(`carHl_${bIdx}_${i}`, { width: 0.2, height: 0.3, depth: 1.5 }, this.scene);
        hl.parent = car;
        hl.position.x = dir * 2.0;
        hl.material = lightMat;
        hl.isPickable = false;

        this.bridgeCars.push({ mesh: car, dir, speed: 18 + (i % 3) * 4 });
      }
    });
  }

  private spawnFlyingBirds(): void {
    const birdMat = new StandardMaterial('seagullMat', this.scene);
    birdMat.diffuseColor = new Color3(0.95, 0.96, 0.98);
    birdMat.emissiveColor = new Color3(0.35, 0.38, 0.42);

    for (let i = 0; i < 18; i++) {
      const root = new TransformNode(`bird_${i}`, this.scene);
      root.position.set(-1780 + (i % 6) * 45, 36 + (i % 4) * 9, -150 + i * 38);

      const lw = MeshBuilder.CreateBox(`lw_${i}`, { width: 1.2, height: 0.08, depth: 0.35 }, this.scene);
      lw.parent = root;
      lw.position.x = -0.6;
      lw.material = birdMat;
      lw.isPickable = false;

      const rw = MeshBuilder.CreateBox(`rw_${i}`, { width: 1.2, height: 0.08, depth: 0.35 }, this.scene);
      rw.parent = root;
      rw.position.x = 0.6;
      rw.material = birdMat;
      rw.isPickable = false;

      this.birds.push({ root, leftWing: lw, rightWing: rw, phase: i * 0.7 });
    }
  }

  private spawnGrassAndTrees(): void {
    const grassMat = new PBRMaterial('grassBladePBR', this.scene);
    grassMat.albedoColor = new Color3(0.22, 0.44, 0.16);
    grassMat.roughness = 0.85;

    const baseGrass = MeshBuilder.CreateBox('baseGrassTuft', { width: 0.7, height: 0.55, depth: 0.7 }, this.scene);
    baseGrass.material = grassMat;
    baseGrass.isVisible = false;

    // İstanbul ve Marmara kıyılarına sık çimen öbekleri
    for (let i = 0; i < 900; i++) {
      const gx = -1880 + ((i * 89) % 3300);
      const gz = -480 + ((i * 131) % 1050);
      const gy = this.world.getHeightAt(gx, gz);
      if (gy < 0.25 || gy > 45) continue;

      const tuft = baseGrass.createInstance(`gt_${i}`);
      tuft.position.set(gx, gy + 0.25, gz);
      tuft.rotation.y = (i * 0.6) % Math.PI;
      tuft.isPickable = false;
    }
  }

  public update(dt: number): void {
    this.time += dt;

    // Köprü üzerinden akan trafik
    for (const c of this.bridgeCars) {
      c.mesh.position.x += c.dir * c.speed * dt;
      if (c.dir === 1 && c.mesh.position.x > -1540) c.mesh.position.x = -1790;
      if (c.dir === -1 && c.mesh.position.x < -1790) c.mesh.position.x = -1540;
    }

    // Gökyüzünde kanat çırparak süzülen kuşlar
    for (const b of this.birds) {
      b.phase += dt * 7.5;
      const flap = Math.sin(b.phase) * 0.48;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
      b.root.position.x += 6.5 * dt;
      b.root.position.z += Math.cos(b.phase * 0.15) * 2.2 * dt;
      if (b.root.position.x > -1500) b.root.position.x = -1860;
    }
  }
}
