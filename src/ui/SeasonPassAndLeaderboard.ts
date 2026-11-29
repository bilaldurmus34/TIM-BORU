import { AssetPackAndDataManager } from '../core/AssetPackAndDataManager';

export class SeasonPassAndLeaderboard {
  private readonly modal: HTMLDivElement;
  private isOpen = false;

  constructor(root: HTMLElement) {
    this.modal = document.createElement('div');
    this.modal.style.cssText =
      'position:fixed;inset:0;background:rgba(6,10,16,0.93);color:#f8fafc;font-family:sans-serif;display:none;align-items:center;justify-content:center;z-index:58;padding:16px;';
    root.appendChild(this.modal);

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Digit9') this.toggle();
    });
  }

  public toggle(): void {
    this.isOpen = !this.isOpen;
    this.modal.style.display = this.isOpen ? 'flex' : 'none';
    if (this.isOpen) {
      document.exitPointerLock?.();
      this.render();
    }
  }

  private render(): void {
    const p = AssetPackAndDataManager.getProfileData();
    const rpLevel = Math.min(50, Math.floor(p.totalXp / 250) + 1);

    this.modal.innerHTML = `
      <div style="width:100%;max-width:520px;background:#0f172a;border:1px solid #facc15;border-radius:12px;padding:18px;display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3 style="margin:0;color:#facc15;">🎖️ SEZON 1: ROYALE PASS & SIRALAMA (9)</h3>
          <button id="btn-close-rp" style="background:#334155;color:#fff;border:none;padding:6px 12px;border-radius:6px;cursor:pointer;">Kapat</button>
        </div>
        <div style="background:#1e293b;padding:10px;border-radius:8px;font-size:13px;">
          <div>Royale Pass Seviyesi: <strong style="color:#38bdf8;">Seviye ${rpLevel} / 50</strong> (${p.totalXp} XP)</div>
          <div>Aktif Ödül: <strong>${rpLevel >= 5 ? 'Altın Kaplama MPT-76' : 'Bordo Komando Beresi'}</strong></div>
        </div>
        <div style="font-size:12px;background:#111827;padding:10px;border-radius:8px;display:flex;flex-direction:column;gap:5px;">
          <strong style="color:#94a3b8;">TÜRKİYE BÖLGE LİDERLİK TABLOSU</strong>
          <div>1. <strong>BÖRÜ-KAPTAN</strong> — 8.450 XP (42 Leş)</div>
          <div>2. <strong>ANADOLU-06</strong> — 6.920 XP (35 Leş)</div>
          <div>3. <strong>${p.callsign} (Sen)</strong> — ${p.totalXp} XP (${p.totalKills} Leş)</div>
        </div>
      </div>
    `;
    this.modal.querySelector('#btn-close-rp')?.addEventListener('click', () => this.toggle());
  }
}
