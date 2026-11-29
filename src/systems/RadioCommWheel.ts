import { RadioAndKillstreak } from './RadioAndKillstreak';

export class RadioCommWheel {
  private readonly wheel: HTMLDivElement;
  private isOpen = false;

  constructor(root: HTMLElement, radio: RadioAndKillstreak) {
    this.wheel = document.createElement('div');
    this.wheel.style.cssText =
      'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(10,15,24,0.92);border:2px solid #38bdf8;border-radius:14px;padding:14px;display:none;flex-direction:column;gap:8px;z-index:48;font-family:sans-serif;min-width:220px;';

    const messages = new Array<string>(
      '🎯 Düşman Görüldü!',
      '🚑 Yardım Edin, Vuruldum!',
      '📦 Buraya Ganimet Var!',
      '🚙 Araç Bulalım!',
      '🛡️ Güvenli Bölgeye Geçelim!'
    );

    this.wheel.innerHTML =
      `<div style="font-size:11px;color:#94a3b8;text-align:center;font-weight:bold;">HIZLI TELSİZ MESAJI (J)</div>` +
      messages
        .map(
          (m) =>
            `<button class="qc-btn" style="background:#1e293b;color:#f8fafc;border:1px solid #334155;padding:7px 12px;border-radius:6px;cursor:pointer;text-align:left;font-size:12px;">${m}</button>`
        )
        .join('');

    root.appendChild(this.wheel);

    this.wheel.querySelectorAll('.qc-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        radio.showMessage(`📻 ${btn.textContent}`, '#facc15');
        this.toggle(false);
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyJ') this.toggle();
    });
  }

  public toggle(force?: boolean): void {
    this.isOpen = force !== undefined ? force : !this.isOpen;
    this.wheel.style.display = this.isOpen ? 'flex' : 'none';
    if (this.isOpen) document.exitPointerLock?.();
  }
}
