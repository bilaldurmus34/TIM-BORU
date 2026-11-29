export class KillFeedAndEmotes {
  private readonly listBox: HTMLDivElement;
  private readonly flashScreen: HTMLDivElement;
  private entries: string[] = [];

  constructor(root: HTMLElement) {
    this.listBox = document.createElement('div');
       this.listBox.style.cssText =
      'position:fixed;top:132px;left:14px;display:flex;flex-direction:column;gap:4px;font-family:sans-serif;font-size:11px;pointer-events:none;z-index:20;';

    root.appendChild(this.listBox);

    this.flashScreen = document.createElement('div');
    this.flashScreen.style.cssText =
      'position:fixed;inset:0;background:#ffffff;opacity:0;pointer-events:none;transition:opacity 0.4s;z-index:50;';
    root.appendChild(this.flashScreen);
  }

  public pushKill(killer: string, victim: string, weapon: string, isHeadshot: boolean): void {
    const icon = isHeadshot ? '🎯 [KAFA]' : '🔫';
    const row = `${killer} ${icon} (${weapon}) ➔ ${victim}`;
    this.entries.unshift(row);
    if (this.entries.length > 4) this.entries.pop();
    this.render();
  }

  public triggerFlashbangEffect(): void {
    this.flashScreen.style.opacity = '0.88';
    setTimeout(() => (this.flashScreen.style.opacity = '0'), 900);
  }

  private render(): void {
    this.listBox.innerHTML = this.entries
      .map(
        (e) =>
          `<div style="background:rgba(10,14,20,0.78);color:#f8fafc;padding:3px 8px;border-left:3px solid #ef4444;border-radius:3px;">${e}</div>`
      )
      .join('');
  }
}
