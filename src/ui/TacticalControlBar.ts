export class TacticalControlBar {
  private readonly bar: HTMLDivElement;

  constructor(root: HTMLElement, isMobile: boolean) {
    this.bar = document.createElement('div');
    this.bar.style.cssText = isMobile
      ? 'display:none;'
      : 'position:fixed;bottom:78px;left:50%;transform:translateX(-50%);background:rgba(10,14,20,0.72);color:#cbd5e1;padding:4px 12px;border-radius:6px;font-family:sans-serif;font-size:11px;border:1px solid rgba(255,255,255,0.12);white-space:nowrap;pointer-events:none;z-index:10;';
    this.bar.textContent =
      '[O] Hassasiyet • [M] Harita • [T] Dürbün • [B] Atış Modu • [N] Gün Batımı/Gece • [H] SİHA • [4/5] Enerji';
    root.appendChild(this.bar);
  }
}
