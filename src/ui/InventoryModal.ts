export interface BagItem {
  id: string;
  name: string;
  desc: string;
  weight: number;
  count: number;
  effectType: 'heal' | 'armor';
  effectValue: number;
}

export interface InventoryActions {
  onUseItem: (item: BagItem) => void;
  onSelectWeapon: (index: number) => void;
  getCurrentWeaponIndex: () => number;
  getStatsText: () => string;
}

export class InventoryModal {
  private readonly overlay: HTMLDivElement;
  public isOpen = false;
  public readonly maxWeight = 100;
  public items: BagItem[] = [
    { id: 'medkit', name: 'İlk Yardım Çantası', desc: '+50 Can yeniler', weight: 15, count: 1, effectType: 'heal', effectValue: 50 },
    { id: 'bandage', name: 'Sargı Bezi (Bandaj)', desc: '+15 Can yeniler', weight: 2, count: 4, effectType: 'heal', effectValue: 15 },
    { id: 'energy', name: 'Enerji İçeceği', desc: '+25 Zırh takviyesi', weight: 4, count: 2, effectType: 'armor', effectValue: 25 }
  ];

  constructor(root: HTMLElement, private readonly actions: InventoryActions) {
    this.overlay = document.createElement('div');
    this.overlay.style.cssText =
      'position:fixed;inset:0;background:rgba(8,12,16,0.88);color:#f3f4f6;font-family:sans-serif;display:none;align-items:center;justify-content:center;z-index:40;padding:16px;';
    root.appendChild(this.overlay);

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyI' || (e.code === 'Escape' && this.isOpen)) this.toggle();
    });
  }

  public toggle(): void {
    this.isOpen = !this.isOpen;
    this.overlay.style.display = this.isOpen ? 'flex' : 'none';
    if (this.isOpen) {
      document.exitPointerLock?.();
      this.render();
    }
  }

    public addLootToBag(_name: string, isArmor: boolean): void {
    const id = isArmor ? 'energy' : 'bandage';
    const found = this.items.find((x) => x.id === id);
    if (found) found.count += 1;
  }

  private getUsedWeight(): number {
    return this.items.reduce((acc, it) => acc + it.weight * it.count, 0);
  }

  public render(): void {
    const activeW = this.actions.getCurrentWeaponIndex();
    const wNames = new Array<string>('MPT-76 (Taarruz)', 'MP5 SMG (Hafif)', 'JNG-90 Bora (Keskin)');

    const weaponHtml = wNames
      .map(
        (wn, idx) =>
          `<button data-widx="${idx}" style="padding:8px 12px;border-radius:6px;border:1px solid ${
            idx === activeW ? '#22c55e' : '#374151'
          };background:${idx === activeW ? '#14532d' : '#1f2937'};color:#fff;cursor:pointer;text-align:left;">
            <strong>${idx + 1}. ${wn}</strong> ${idx === activeW ? '✓ Kuşanıldı' : ''}
          </button>`
      )
      .join('');

    const itemsHtml = this.items
      .filter((i) => i.count > 0)
      .map(
        (it) =>
          `<div style="display:flex;justify-content:space-between;align-items:center;background:#161b22;padding:10px;border-radius:6px;border:1px solid #30363d;">
            <div>
              <strong>${it.name}</strong> (x${it.count})
              <div style="font-size:12px;color:#9ca3af;">${it.desc} • Ağırlık: ${it.weight * it.count}kg</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button data-use="${it.id}" style="padding:6px 10px;background:#2563eb;color:#fff;border:none;border-radius:4px;cursor:pointer;">Kullan</button>
              <button data-drop="${it.id}" style="padding:6px 10px;background:#991b1b;color:#fff;border:none;border-radius:4px;cursor:pointer;">Bırak</button>
            </div>
          </div>`
      )
      .join('');

    this.overlay.innerHTML = `
      <div style="width:100%;max-width:560px;background:#0d1117;border:1px solid #30363d;border-radius:10px;padding:18px;display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3 style="margin:0;color:#4cc9f0;">TAKTİK ÇANTA & TEÇHİZAT</h3>
          <button id="btn-close-inv" style="background:#374151;color:#fff;border:none;padding:6px 12px;border-radius:6px;cursor:pointer;">Kapat (I)</button>
        </div>
        <div style="font-size:13px;color:#cbd5e1;">${this.actions.getStatsText()} • Kapasite: ${this.getUsedWeight()}/${this.maxWeight} kg</div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          <div style="font-size:12px;color:#9ca3af;">SİLAH SLOTLARI</div>
          ${weaponHtml}
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;max-height:220px;overflow-y:auto;">
          <div style="font-size:12px;color:#9ca3af;">ÇANTA İÇERİĞİ</div>
          ${itemsHtml || '<div style="color:#6b7280;font-size:13px;">Çanta boş.</div>'}
        </div>
      </div>
    `;

    this.overlay.querySelector('#btn-close-inv')?.addEventListener('click', () => this.toggle());

    this.overlay.querySelectorAll('[data-widx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number((btn as HTMLElement).dataset.widx);
        this.actions.onSelectWeapon(idx);
        this.render();
      });
    });

    this.overlay.querySelectorAll('[data-use]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).dataset.use;
        const item = this.items.find((x) => x.id === id);
        if (item && item.count > 0) {
          item.count--;
          this.actions.onUseItem(item);
          this.render();
        }
      });
    });

    this.overlay.querySelectorAll('[data-drop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).dataset.drop;
        const item = this.items.find((x) => x.id === id);
        if (item && item.count > 0) {
          item.count--;
          this.render();
        }
      });
    });
  }
}
