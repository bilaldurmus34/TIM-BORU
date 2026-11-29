export class TacticalControlBar {
  private readonly bar: HTMLDivElement;
  private readonly fpsBadge: HTMLDivElement;

  constructor(root: HTMLElement, isMobile: boolean) {
    // 1. Alt Kısayol İpucu Çubuğu
    this.bar = document.createElement('div');
    this.bar.style.cssText = isMobile
      ? 'display:none;'
      : 'position:fixed;bottom:78px;left:50%;transform:translateX(-50%);background:rgba(10,14,20,0.72);color:#cbd5e1;padding:4px 12px;border-radius:6px;font-family:sans-serif;font-size:11px;border:1px solid rgba(255,255,255,0.12);white-space:nowrap;pointer-events:none;z-index:10;';
    this.bar.textContent =
      '[O] Hassasiyet • [M] Harita • [T] Dürbün • [B] Atış Modu • [N] Gün Batımı/Gece • [H] SİHA • [4/5] Enerji';
    root.appendChild(this.bar);

    // 2. Sol Üst Canlı FPS & Gecikme Sayacı
    this.fpsBadge = document.createElement('div');
    this.fpsBadge.style.cssText =
      'position:fixed;top:8px;left:14px;background:rgba(10,14,20,0.82);color:#22c55e;padding:4px 10px;border-radius:6px;font-family:monospace;font-size:12px;font-weight:bold;border:1px solid rgba(34,197,94,0.35);pointer-events:none;z-index:20;';
    this.fpsBadge.textContent = 'FPS: --';
    root.appendChild(this.fpsBadge);

    this.startFpsLoop();
  }

  private startFpsLoop(): void {
    let frames = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      frames++;
      if (now - lastTime >= 500) {
        const fps = Math.round((frames * 1000) / (now - lastTime));
        const frameMs = (1000 / Math.max(1, fps)).toFixed(1);
        this.fpsBadge.textContent = `FPS: ${fps} (${frameMs} ms)`;
        this.fpsBadge.style.color = fps >= 55 ? '#22c55e' : fps >= 30 ? '#facc15' : '#ef4444';
        frames = 0;
        lastTime = now;
      }
      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }
}
