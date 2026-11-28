import { SettingsStore } from '../core/SettingsStore';

export class SettingsModal {
  private readonly modal: HTMLDivElement;
  public isOpen = false;

  constructor(root: HTMLElement) {
    this.modal = document.createElement('div');
    this.modal.style.cssText =
      'position:fixed;inset:0;background:rgba(6,10,15,0.92);color:#f8fafc;font-family:sans-serif;display:none;align-items:center;justify-content:center;z-index:55;padding:16px;';
    root.appendChild(this.modal);

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyO') this.toggle();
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

  private renderSlider(key: string, label: string, val: number, min: number, max: number): string {
    return `
      <div style="display:flex;flex-direction:column;gap:4px;">
        <div style="display:flex;justify-content:space-between;font-size:12px;">
          <span>${label}</span><strong id="val_${key}">${val}</strong>
        </div>
        <input type="range" data-key="${key}" min="${min}" max="${max}" value="${val}" style="width:100%;accent-color:#38bdf8;" />
      </div>
    `;
  }

  public render(): void {
    const s = SettingsStore.data;
    this.modal.innerHTML = `
      <div style="width:100%;max-width:540px;background:#0f172a;border:1px solid #334155;border-radius:10px;padding:18px;display:flex;flex-direction:column;gap:12px;max-height:85vh;overflow-y:auto;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3 style="margin:0;color:#38bdf8;">HASSASİYET & OYUN AYARLARI (O)</h3>
          <button id="btn-close-set" style="background:#334155;color:#fff;border:none;padding:6px 12px;border-radius:6px;cursor:pointer;">Kapat</button>
        </div>
        ${this.renderSlider('cameraSens', '3. Şahıs / Genel Kamera Hassasiyeti', s.cameraSens, 10, 250)}
        ${this.renderSlider('adsSens', 'Nişan Alma (ADS / Lazer) Hassasiyeti', s.adsSens, 10, 200)}
        ${this.renderSlider('scope2xSens', '2x Dürbün Hassasiyeti', s.scope2xSens, 10, 150)}
        ${this.renderSlider('scope4xSens', '4x ACOG Dürbün Hassasiyeti', s.scope4xSens, 5, 120)}
        ${this.renderSlider('scope8xSens', '8x Keskin Nişancı Dürbün Hassasiyeti', s.scope8xSens, 5, 100)}
        ${this.renderSlider('fov', 'Görüş Açısı (FOV)', s.fov, 50, 85)}
        <div style="display:flex;gap:16px;font-size:13px;padding-top:4px;">
          <label><input type="checkbox" id="chk-autoloot" ${s.autoLoot ? 'checked' : ''} /> Otomatik Ganimet Toplama</label>
          <label><input type="checkbox" id="chk-dmgnum" ${s.showDamageNumbers ? 'checked' : ''} /> Hasar Sayılarını Göster</label>
        </div>
        <div style="display:flex;justify-content:space-between;padding-top:8px;">
          <button id="btn-reset-set" style="background:#991b1b;color:#fff;border:none;padding:8px 14px;border-radius:6px;cursor:pointer;">Varsayılana Sıfırla</button>
          <button id="btn-save-set" style="background:#16a34a;color:#fff;border:none;padding:8px 18px;border-radius:6px;font-weight:bold;cursor:pointer;">Kaydet ve Dön</button>
        </div>
      </div>
    `;

    this.modal.querySelectorAll('input[type="range"]').forEach((el) => {
      el.addEventListener('input', () => {
        const inp = el as HTMLInputElement;
        const k = inp.dataset.key as keyof typeof s;
        const num = Number(inp.value);
        (s[k] as number) = num;
        const lbl = this.modal.querySelector(`#val_${k}`);
        if (lbl) lbl.textContent = String(num);
      });
    });

    this.modal.querySelector('#chk-autoloot')?.addEventListener('change', (e) => {
      s.autoLoot = (e.target as HTMLInputElement).checked;
    });
    this.modal.querySelector('#chk-dmgnum')?.addEventListener('change', (e) => {
      s.showDamageNumbers = (e.target as HTMLInputElement).checked;
    });
    this.modal.querySelector('#btn-reset-set')?.addEventListener('click', () => {
      SettingsStore.reset();
      this.render();
    });
    this.modal.querySelector('#btn-save-set')?.addEventListener('click', () => {
      SettingsStore.save();
      this.toggle();
    });
    this.modal.querySelector('#btn-close-set')?.addEventListener('click', () => this.toggle());
  }
}
