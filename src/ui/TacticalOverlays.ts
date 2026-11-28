import { MARMARA_REGIONS } from '../world/MarmaraWorld';

export class TacticalOverlays {
  private readonly scopeOverlay: HTMLDivElement;
  private readonly hitmarker: HTMLDivElement;
  private readonly mapModal: HTMLDivElement;
  private readonly mapCanvas: HTMLCanvasElement;
  private isMapOpen = false;

  constructor(root: HTMLElement) {
    // 1. Dürbün Nişangâh Katmanı
    this.scopeOverlay = document.createElement('div');
    this.scopeOverlay.style.cssText =
      'position:fixed;inset:0;pointer-events:none;display:none;align-items:center;justify-content:center;background:radial-gradient(circle, transparent 28%, rgba(0,0,0,0.88) 62%);z-index:12;';
    this.scopeOverlay.innerHTML = `
      <div style="width:260px;height:260px;border:2px solid rgba(255,255,255,0.5);border-radius:50%;position:relative;">
        <div style="position:absolute;top:50%;left:0;right:0;height:1px;background:rgba(239,68,68,0.85);"></div>
        <div style="position:absolute;left:50%;top:0;bottom:0;width:1px;background:rgba(239,68,68,0.85);"></div>
      </div>
    `;
    root.appendChild(this.scopeOverlay);

    // 2. İsabet İşareti (Hitmarker)
    this.hitmarker = document.createElement('div');
    this.hitmarker.style.cssText =
      'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);color:#ef4444;font-size:26px;font-weight:bold;pointer-events:none;display:none;z-index:15;text-shadow:0 0 6px #000;';
    this.hitmarker.textContent = '✕';
    root.appendChild(this.hitmarker);

    // 3. Tam Ekran Marmara-Karadeniz Haritası (M Tuşu)
    this.mapModal = document.createElement('div');
    this.mapModal.style.cssText =
      'position:fixed;inset:0;background:rgba(6,10,15,0.92);display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;z-index:45;color:#f8fafc;font-family:sans-serif;';
    this.mapModal.innerHTML = `
      <div style="display:flex;justify-content:space-between;width:90%;max-width:640px;">
        <strong>MARMARA – KARADENİZ OPERASYON HARİTASI (M)</strong>
        <button id="btn-close-map" style="background:#334155;color:#fff;border:none;padding:4px 12px;border-radius:4px;cursor:pointer;">Kapat</button>
      </div>
      <canvas id="full-map-canvas" width="640" height="360" style="width:90%;max-width:640px;border:2px solid #38bdf8;border-radius:8px;background:#0f293a;"></canvas>
      <div style="font-size:12px;color:#94a3b8;">Yeşil Üçgen: Sen • Mavi Çember: Güvenli Bölge • Kırmızı Kareler: Askerî Üsler</div>
    `;
    root.appendChild(this.mapModal);
    this.mapCanvas = this.mapModal.querySelector('#full-map-canvas') as HTMLCanvasElement;

    this.mapModal.querySelector('#btn-close-map')?.addEventListener('click', () => this.toggleMap());
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyM') this.toggleMap();
    });
  }

  public setScopeVisible(visible: boolean): void {
    this.scopeOverlay.style.display = visible ? 'flex' : 'none';
  }

  public flashHitmarker(dmg = 34, isHead = false): void {
    this.hitmarker.style.color = isHead ? '#facc15' : '#ef4444';
    this.hitmarker.textContent = isHead ? `✕ -${dmg} KAFA!` : `✕ -${dmg}`;
    this.hitmarker.style.display = 'block';
    setTimeout(() => (this.hitmarker.style.display = 'none'), 240);
  }


  public toggleMap(): void {
    this.isMapOpen = !this.isMapOpen;
    this.mapModal.style.display = this.isMapOpen ? 'flex' : 'none';
    if (this.isMapOpen) document.exitPointerLock?.();
  }

  public updateFullMap(playerX: number, playerZ: number, zoneRadius: number): void {
    if (!this.isMapOpen) return;
    const ctx = this.mapCanvas.getContext('2d');
    if (!ctx) return;

    const w = this.mapCanvas.width;
    const h = this.mapCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const toScreenX = (wx: number) => ((wx + 2100) / 3800) * w;
    const toScreenY = (wz: number) => ((900 - wz) / 1650) * h;

    // Güvenli Alan Çemberi
    ctx.beginPath();
    ctx.arc(toScreenX(-200), toScreenY(0), (zoneRadius / 3800) * w, 0, Math.PI * 2);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Şehir & İlçe İsimleri
    ctx.font = '10px sans-serif';
    for (const r of MARMARA_REGIONS) {
      const sx = toScreenX(r.x);
      const sy = toScreenY(r.z);
      ctx.fillStyle = r.isMilitary ? '#f87171' : '#e2e8f0';
      ctx.fillRect(sx - 3, sy - 3, 6, 6);
      ctx.fillText(r.district, sx + 5, sy + 3);
    }

    // Oyuncu Konumu
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(toScreenX(playerX), toScreenY(playerZ), 6, 0, Math.PI * 2);
    ctx.fill();
  }
}
