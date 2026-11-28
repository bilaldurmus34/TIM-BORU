import { Color3, MeshBuilder, Scene, StandardMaterial, UniversalCamera, Vector3 } from '@babylonjs/core';

export class RadioAndKillstreak {
  private readonly toastBox: HTMLDivElement;
  public airstrikeReady = false;

  constructor(root: HTMLElement) {
    this.toastBox = document.createElement('div');
    this.toastBox.style.cssText =
      'position:fixed;top:92px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.9);color:#38bdf8;border:1px solid #38bdf8;padding:6px 16px;border-radius:6px;font-family:sans-serif;font-size:13px;font-weight:bold;display:none;z-index:25;';
    root.appendChild(this.toastBox);
  }

  public showMessage(text: string, color = '#38bdf8'): void {
    this.toastBox.style.color = color;
    this.toastBox.style.borderColor = color;
    this.toastBox.textContent = text;
    this.toastBox.style.display = 'block';
    setTimeout(() => (this.toastBox.style.display = 'none'), 2800);
  }

  public sendRadioCall(index: number): void {
    const calls = new Array<string>(
      '📻 Telsiz: "Düşman temas hattında, dikkat!"',
      '📻 Telsiz: "Güvenli bölgeye intikal edelim!"',
      '📻 Telsiz: "Sıhhi malzeme ve mühimmat lazım!"',
      '📻 Telsiz: "Bölge temiz, ilerleyin!"'
    );
    this.showMessage(calls.at(index % calls.length)!, '#facc15');
  }

  public callAirstrike(
    scene: Scene,
    camera: UniversalCamera,
    kills: number,
    onImpact: (pos: Vector3) => void
  ): boolean {
    if (kills < 2) {
      this.showMessage('⚠️ SİHA Hava Desteği için en az 2 Leş gerekli!', '#f87171');
      return false;
    }

    const origin = camera.globalPosition.clone();
    const dir = camera.getDirection(Vector3.Forward());
    const target = origin.add(dir.scale(45));
    target.y = Math.max(0.5, target.y - 6);

    // Lazer işaretleyici sütun
    const beacon = MeshBuilder.CreateCylinder('airstrikeBeacon', { diameter: 1.2, height: 60 }, scene);
    beacon.position.set(target.x, target.y + 30, target.z);
    const mat = new StandardMaterial('beaconMat', scene);
    mat.emissiveColor = new Color3(1, 0.15, 0.15);
    mat.alpha = 0.5;
    beacon.material = mat;
    beacon.isPickable = false;

    this.showMessage('🛩️ SİHA Koordinatı Kilitlendi! 2.5 sn içinde vuruş!', '#ef4444');

    setTimeout(() => {
      beacon.dispose();
      onImpact(target);
    }, 2500);

    return true;
  }
}
