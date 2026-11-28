import {
  Color3,
  Mesh,
  MeshBuilder,
  PBRMaterial,
  Scene,
  StandardMaterial
} from '@babylonjs/core';

export class SeaAndAirTraffic {
  private readonly ferries: Mesh[] = [];
  private readonly jets: Mesh[] = [];

  constructor(private readonly scene: Scene) {
    this.buildBridgeLights();
    this.spawnBosphorusFerries();
    this.spawnPatrolJets();
  }

  private buildBridgeLights(): void {
    const ledMat = new StandardMaterial('bridgeLedMat', this.scene);
    ledMat.emissiveColor = new Color3(0.2, 0.78, 1.0);

    const bridgeZs = new Array<number>(115, 420);
    bridgeZs.forEach((bz, bIdx) => {
      for (let x = -1718; x <= -1618; x += 10) {
        const bulb = MeshBuilder.CreateSphere(`bLed_${bIdx}_${x}`, { diameter: 0.45, segments: 6 }, this.scene);
        bulb.position.set(x, 14.3, bz - 6.6);
        bulb.material = ledMat;
        bulb.isPickable = false;
      }
    });
  }

  private spawnBosphorusFerries(): void {
    const hullMat = new PBRMaterial('ferryHullPBR', this.scene);
    hullMat.albedoColor = new Color3(0.92, 0.93, 0.95);
    hullMat.roughness = 0.4;

    const cabinWin = new StandardMaterial('ferryWinMat', this.scene);
    cabinWin.emissiveColor = new Color3(1.0, 0.85, 0.45);

    [-80, 260].forEach((fz, idx) => {
      const ferry = MeshBuilder.CreateBox(`ferry_${idx}`, { width: 4.5, height: 2.8, depth: 16 }, this.scene);
      ferry.position.set(-1668, 0.6, fz);
      ferry.material = hullMat;
      ferry.isPickable = false;

      const deck = MeshBuilder.CreateBox(`ferryDeck_${idx}`, { width: 3.8, height: 1.4, depth: 10 }, this.scene);
      deck.parent = ferry;
      deck.position.y = 1.9;
      deck.material = cabinWin;
      deck.isPickable = false;

      this.ferries.push(ferry);
    });
  }

  private spawnPatrolJets(): void {
    const jetMat = new PBRMaterial('jetPBR', this.scene);
    jetMat.albedoColor = new Color3(0.28, 0.31, 0.35);
    jetMat.metallic = 0.85;
    jetMat.roughness = 0.25;

    const burnerMat = new StandardMaterial('afterburnerMat', this.scene);
    burnerMat.emissiveColor = new Color3(1.0, 0.55, 0.12);

    for (let i = 0; i < 2; i++) {
      const jet = MeshBuilder.CreateCylinder(`patrolJet_${i}`, { diameterTop: 0.2, diameterBottom: 1.8, height: 11, tessellation: 8 }, this.scene);
      jet.rotation.z = -Math.PI / 2;
      jet.position.set(-1800 + i * 1400, 295 + i * 25, -120 + i * 280);
      jet.material = jetMat;
      jet.isPickable = false;

      const wing = MeshBuilder.CreateBox(`jetWing_${i}`, { width: 2.6, height: 0.2, depth: 9.5 }, this.scene);
      wing.parent = jet;
      wing.material = jetMat;
      wing.isPickable = false;

      const flame = MeshBuilder.CreateSphere(`jetFlame_${i}`, { diameter: 1.1 }, this.scene);
      flame.parent = jet;
      flame.position.y = -5.6;
      flame.material = burnerMat;
      flame.isPickable = false;

      this.jets.push(jet);
    }
  }

  public update(dt: number): void {
    this.ferries.forEach((f, idx) => {
      const dir = idx % 2 === 0 ? 1 : -1;
      f.position.z += dir * 6.5 * dt;
      if (f.position.z > 580) f.position.z = -310;
      if (f.position.z < -310) f.position.z = 580;
    });

    for (const j of this.jets) {
      j.position.x += 55 * dt;
      if (j.position.x > 1850) j.position.x = -1950;
    }
  }
}
