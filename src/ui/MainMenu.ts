import { ActiveBackend } from '../core/EngineManager';
import { GameConfig, PlatformType } from '../core/GameConfig';

export class MainMenu {
  private readonly container: HTMLDivElement;

  constructor(
    root: HTMLElement,
    platform: PlatformType,
    backend: ActiveBackend,
    onStartGame: (mode: string) => void
  ) {
    this.container = document.createElement('div');
    this.container.className = 'main-menu-overlay';
    const platformLabel = platform === 'pc' ? 'PC Havuzu (Klavye/Fare)' : 'Mobil Havuzu (Dokunmatik)';

    this.container.innerHTML = `
      <div class="menu-card">
        <div class="menu-badge">TÜRKİYE BATTLE ROYALE • MARMARA HATTı</div>
        <h1 class="menu-title">${GameConfig.GAME_TITLE}</h1>
        <p class="menu-subtitle">Sürüm ${GameConfig.VERSION} • Motor: <strong>${backend}</strong></p>
        <div class="menu-info-box">
          <span>Harita: <strong>İstanbul – Kocaeli – Sakarya – Düzce – Akçakoca</strong></span>
        </div>
        <div class="menu-info-box">
          <span>Havuz: <strong>${platformLabel}</strong></span>
          <select id="br-mode-select" style="background:#111827;color:#fff;border:1px solid #374151;padding:4px 8px;border-radius:4px;">
            <option value="solo">Tekli (Solo)</option>
            <option value="duo">İkili (Duo)</option>
            <option value="squad">Takımlı (Squad)</option>
          </select>
        </div>
        <button id="btn-start-match" class="btn-primary">MAÇA KATIL (İSTANBUL - KADIKÖY)</button>
        <p class="menu-controls-hint">
          <strong>WASD</strong> Hareket • <strong>Sol Tık</strong> Ateş • <strong>Sağ Tık</strong> Dürbün • <strong>R</strong> Şarjör • <strong>Z</strong> Yatma • <strong>F</strong> Araç/Ganimet • <strong>C</strong> FPS/TPS
        </p>
      </div>
    `;

    root.appendChild(this.container);
    const startBtn = this.container.querySelector('#btn-start-match') as HTMLButtonElement;
    const modeSel = this.container.querySelector('#br-mode-select') as HTMLSelectElement;

    startBtn.addEventListener('click', () => {
      this.hide();
      onStartGame(modeSel.value);
    });
  }

  public hide(): void { this.container.style.display = 'none'; }
  public show(): void { this.container.style.display = 'flex'; }
}
