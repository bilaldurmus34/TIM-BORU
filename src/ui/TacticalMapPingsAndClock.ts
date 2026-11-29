import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, UniversalCamera, Vector3 } from '@babylonjs/core';

export class TacticalMapPingsAndClock {
  private activePing: Mesh | null = null;
  private readonly clockBadge: HTMLDivElement;

  constructor(private readonly scene: Scene, root: HTMLElement) {
    this.clockBadge = document.createElement('div');
    this.clockBadge.style.cssText =
      'position:fixed;top:36px;left:50%;transform:translateX(-50%);background:rgba(10,14,20,0.75);color:#38bdf8;padding:2px 10px;border-radius:10px;font-family:monospace;font-size:11px;border:1px solid rgba(56,189,248,0.35);pointer-events:none;z-index:18;';
    root.appendChild(this.clockBadge);
  }

  public placeWorldPing(camera: UniversalCamera): void {
    if (this.activePing) this.activePing.dispose();

    const origin = camera.globalPosition.clone();
    const dir = camera.getDirection(Vector3.Forward());
    const target = origin.add(dir.scale(40));

    const beam = MeshBuilder.CreateCylinder('worldPingBeam', { diameter: 0.5, height: 80 }, this.scene);
    beam.position.set(target.x, Math.max(0, target.y) + 35, target.z);
    const mat = new StandardMaterial('pingBeamMat', this.scene);
    mat.emissiveColor = new Color3(0.2, 0.95, 0.45);
    mat.alpha = 0.45;
    beam.material = mat;
    beam.isPickable = false;

    this.activePing = beam;
    setTimeout(() => {
      if (this.activePing === beam) {
        beam.dispose();
        this.activePing = null;
      }
    }, 12000);
  }

  public updateClock(matchSec: number): void {
    const cycle = 120 - (Math.floor(matchSec) % 120);
    const m = Math.floor(cycle / 60);
    const s = String(cycle % 60).padStart(2, '0');
    this.clockBadge.textContent = `⏱️ Çember Daralması: 0${m}:${s}`;
  }
}
