import { AssetPackAndDataManager } from '../core/AssetPackAndDataManager';

export class MatchSummaryOverlay {
  private readonly overlay: HTMLDivElement;
  private shown = false;

  constructor(root: HTMLElement) {
    this.overlay = document.createElement('div');
    this.overlay.style.cssText =
      'position:fixed;inset:0;background:rgba(6,10,16,0.94);color:#f8fafc;font-family:sans-serif;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;z-index:60;padding:20px;';
    root.appendChild(this.overlay);
  }

  public showResult(victory: boolean, kills: number, region: string, survivalSec: number): void {
    if (this.shown) return;
    this.shown = true;
    document.exitPointerLock?.();

    const updatedProfile = AssetPackAndDataManager.recordMatchStats(kills, victory, survivalSec);
    const mins = Math.floor(survivalSec / 60);
    const secs = Math.floor(survivalSec % 60);
    const xp = kills * 120 + Math.floor(survivalSec * 2) + (victory ? 500 : 100);

    this.overlay.innerHTML = `
      <div style="background:#111827;border:2px solid ${victory ? '#facc15' : '#ef4444'};border-radius:12px;padding:24px;max-width:440px;width:100%;text-align:center;display:flex;flex-direction:column;gap:12px;">
        <div style="font-size:12px;letter-spacing:2px;color:#94a3b8;">TİM-BÖRÜ OPERASYON RAPORU</div>
        <h1 style="margin:0;color:${victory ? '#facc15' : '#f87171'};">
          ${victory ? '🏆 1. OLDUN • ZAFER!' : 'ELENDİN!'}
        </h1>
        <div style="background:#1e293b;padding:12px;border-radius:8px;display:flex;flex-direction:column;gap:6px;font-size:14px;">
          <div>Son Konum: <strong>${region}</strong></div>
          <div>Elenen Rakip (Leş): <strong>${kills}</strong></div>
          <div>Hayatta Kalma Süresi: <strong>${mins} dk ${secs} sn</strong></div>
          <div>Kazanılan Puan: <strong style="color:#38bdf8;">+${xp} XP</strong></div>
          <div>Güncel Rütbe: <strong style="color:#22c55e;">${updatedProfile.rankTitle} (Toplam ${updatedProfile.totalXp} XP)</strong></div>
        </div>
        <button onclick="location.reload()" style="padding:12px;background:#16a34a;color:#fff;border:none;border-radius:8px;font-size:15px;font-weight:bold;cursor:pointer;">
          YENİ OPERASYONA BAŞLA
        </button>
      </div>
    `;
    this.overlay.style.display = 'flex';
  }
}
