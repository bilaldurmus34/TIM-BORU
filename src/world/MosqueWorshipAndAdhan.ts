import {
  Color3,
  MeshBuilder,
  PBRMaterial,
  Scene,
  StandardMaterial,
  TransformNode,
  Vector3
} from '@babylonjs/core';
import { MarmaraWorld } from './MarmaraWorld';

export class MosqueWorshipAndAdhan {
  private readonly mosquePos: Vector3;
  private isPraying = false;
  private prayTimer = 0;
  private adhanPlaying = false;
  private readonly worshippers: TransformNode[] = [];

  constructor(private readonly scene: Scene, world: MarmaraWorld) {
    const mx = -1825;
    const mz = -165;
    const my = world.getHeightAt(mx, mz);
    this.mosquePos = new Vector3(mx, my, mz);

    this.buildMosqueInterior();
  }

  private buildMosqueInterior(): void {
    const carpetMat = new PBRMaterial('mosqueCarpetPBR', this.scene);
    carpetMat.albedoColor = new Color3(0.55, 0.12, 0.14);
    carpetMat.roughness = 0.92;

    const goldMat = new StandardMaterial('mihrabGoldMat', this.scene);
    goldMat.emissiveColor = new Color3(0.85, 0.68, 0.2);

    const carpet = MeshBuilder.CreateBox('mosqueCarpet', { width: 20, height: 0.15, depth: 20 }, this.scene);
    carpet.position.set(this.mosquePos.x, this.mosquePos.y + 0.12, this.mosquePos.z);
    carpet.material = carpetMat;

    const mihrab = MeshBuilder.CreateBox('mosqueMihrab', { width: 3.2, height: 5.5, depth: 0.8 }, this.scene);
    mihrab.position.set(this.mosquePos.x, this.mosquePos.y + 2.8, this.mosquePos.z + 10.5);
    mihrab.material = goldMat;

    const robeMat = new PBRMaterial('worshipperMat', this.scene);
    robeMat.albedoColor = new Color3(0.9, 0.92, 0.94);
    robeMat.roughness = 0.8;

    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const pRoot = new TransformNode(`worshipper_${i}`, this.scene);
      pRoot.position.set(this.mosquePos.x + i * 2.1, this.mosquePos.y + 0.2, this.mosquePos.z + 4);

      const body = MeshBuilder.CreateCylinder(`wBody_${i}`, { diameter: 0.45, height: 1.45, tessellation: 12 }, this.scene);
      body.parent = pRoot;
      body.position.y = 0.72;
      body.material = robeMat;
      body.isPickable = false;

      this.worshippers.push(pRoot);
    }
  }

  public triggerAdhanMelody(): void {
    if (this.adhanPlaying) return;
    this.adhanPlaying = true;

    try {
      const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const notes = [293.66, 311.13, 369.99, 392.0, 440.0, 392.0, 369.99, 311.13, 293.66];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * 0.95;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.07, start + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.92);
      });
    } catch {
      // Ses izni bekleniyor
    }

    setTimeout(() => (this.adhanPlaying = false), 15000);
  }

  public startPrayer(): boolean {
    if (this.isPraying) return false;
    this.isPraying = true;
    this.prayTimer = 6.0;
    return true;
  }

  public update(dt: number, playerPos: Vector3, playerRoot: TransformNode): { nearMosque: boolean; praying: boolean; finished: boolean } {
    const dist = Vector3.Distance(playerPos, this.mosquePos);
    const nearMosque = dist < 28;

    if (dist < 110 && !this.adhanPlaying) {
      this.triggerAdhanMelody();
    }

    const wave = Math.max(0, Math.sin(performance.now() * 0.0015));
    for (const w of this.worshippers) {
      w.rotation.x = wave * 0.9;
    }

    if (this.isPraying) {
      this.prayTimer -= dt;
      const phase = 6.0 - this.prayTimer;
      playerRoot.rotation.x = phase > 2 && phase < 5 ? 1.15 : phase >= 1 && phase <= 2 ? 0.65 : 0;

      if (this.prayTimer <= 0) {
        this.isPraying = false;
        playerRoot.rotation.x = 0;
        return { nearMosque, praying: false, finished: true };
      }
      return { nearMosque, praying: true, finished: false };
    }

    return { nearMosque, praying: false, finished: false };
  }
}
