import { ActiveBackend } from '../core/EngineManager';
import { GameConfig, PlatformType } from '../core/GameConfig';

export class MainMenu {
  private readonly container: HTMLDivElement;

  constructor(
    root: HTMLElement,
    platform: PlatformType,
    backend: ActiveBackend,
    onStartGame: () => void
  ) {
    this.container = document.createElement('div');
    this.container.className = 'main-menu-overlay';

    const platformLabel = platform === 'pc' ? 'PC Havuzu (Klavye/Fare)' : 'Mobil Havuzu (Dokunmatik)';

    this.container.innerHTML = `
      <div class="menu-card">
        <div class="menu-badge">TÜRKİYE BATTLE ROYALE</div>
        <h1 class="menu-title">${GameConfig.GAME_TITLE}</h1>
        <p class="menu-subtitle">Sürüm ${GameConfig.VERSION} • Grafik Motoru: <strong>${backend}</strong></p>
        <div class="menu-info-box">
          <span>Eşleştirme Havuzu:</span>
          <strong>${platformLabel}</strong>
        </div>
        <button id="btn-start-match" class="btn-primary">EĞİTİM ALANINA GİR</button>
        <p class="menu-controls-hint">
          PC Kontrolleri: <strong>WASD</strong> Hareket • <strong>Fare</strong> Bakış • <strong>Shift</strong> Koşu • <strong>Boşluk</strong> Zıpla • <strong>C</strong> FPS/TPS Geçişi
        </p>
      </div>
    `;

    root.appendChild(this.container);

    const startBtn = this.container.querySelector('#btn-start-match') as HTMLButtonElement;
    startBtn.addEventListener('click', () => {
      this.hide();
      onStartGame();
    });
  }

  public hide(): void {
    this.container.style.display = 'none';
  }

  public show(): void {
    this.container.style.display = 'flex';
  }
}
