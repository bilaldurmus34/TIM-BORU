import { AssetPackAndDataManager } from '../core/AssetPackAndDataManager';
import { ActiveBackend } from '../core/EngineManager';
import { GameConfig, PlatformType } from '../core/GameConfig';

export interface LobbyConfig {
  mode: string;
  camoHex: string;
  serverUrl: string;
}

export class MainMenu {
  private readonly container: HTMLDivElement;

  constructor(
    root: HTMLElement,
    platform: PlatformType,
    backend: ActiveBackend,
    onStartGame: (cfg: LobbyConfig) => void
  ) {
    this.container = document.createElement('div');
    this.container.className = 'main-menu-overlay';
    const platformLabel = platform === 'pc' ? 'PC Havuzu' : 'Mobil Havuzu';
    const profile = AssetPackAndDataManager.getProfileData();
    const storage = AssetPackAndDataManager.getStorageReport();
    const replayText =
      storage.replaySizesMb.length > 0
        ? storage.replaySizesMb.map((m) => `${m} MB`).join(', ')
        : 'Henüz maç kaydı yok';

    this.container.innerHTML = `
      <div class="menu-card" style="max-width:540px;">
        <div class="menu-badge">TÜRKİYE BATTLE ROYALE • SEZON 1: MARMARA HATTI</div>
        <h1 class="menu-title">${GameConfig.GAME_TITLE}</h1>
        <p class="menu-subtitle">Sürüm ${GameConfig.VERSION} • ${backend} • ${platformLabel}</p>

        <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:8px 12px;margin-bottom:10px;font-size:12px;display:flex;justify-content:space-between;color:#e2e8f0;">
          <span>🎖️ <strong>${profile.callsign}</strong> (${profile.rankTitle})</span>
          <span>⚔️ Leş: <strong>${profile.totalKills}</strong> • 🏆 Zafer: <strong>${profile.wins}</strong> • XP: <strong>${profile.totalXp}</strong></span>
        </div>

        <div style="display:flex;gap:6px;justify-content:center;margin-bottom:10px;flex-wrap:wrap;">
          <button class="tab-btn" data-tab="play" style="padding:6px 10px;background:#2563eb;color:#fff;border:none;border-radius:5px;cursor:pointer;">Lobi</button>
          <button class="tab-btn" data-tab="gear" style="padding:6px 10px;background:#1f2937;color:#fff;border:none;border-radius:5px;cursor:pointer;">Teçhizat</button>
          <button class="tab-btn" data-tab="quests" style="padding:6px 10px;background:#1f2937;color:#fff;border:none;border-radius:5px;cursor:pointer;">Görevler</button>
          <button class="tab-btn" data-tab="net" style="padding:6px 10px;background:#1f2937;color:#fff;border:none;border-radius:5px;cursor:pointer;">Çok Oyunculu & OBB</button>
        </div>

        <div id="tab-play" class="menu-tab">
          <div class="menu-info-box">
            <span>Mod Seçimi:</span>
            <select id="br-mode-select" style="background:#111827;color:#fff;border:1px solid #374151;padding:4px 8px;border-radius:4px;">
              <option value="solo">Tekli (Solo)</option>
              <option value="duo">İkili (Duo)</option>
              <option value="squad">Takımlı (Squad)</option>
            </select>
          </div>
          <div class="menu-info-box">
            <span>Bölge: <strong>İstanbul – Kocaeli – Sakarya – Düzce – Akçakoca</strong></span>
          </div>
        </div>

        <div id="tab-gear" class="menu-tab" style="display:none;">
          <div class="menu-info-box">
            <span>Üniforma Kamuflajı:</span>
            <select id="camo-select" style="background:#111827;color:#fff;border:1px solid #374151;padding:4px 8px;border-radius:4px;">
              <option value="#3d4f38">TSK Orman Yeşili</option>
              <option value="#8c7a5b">Bozkır Çöl Kamuflajı</option>
              <option value="#2b3440">Gece Operasyon Siyahı</option>
            </select>
          </div>
        </div>

        <div id="tab-quests" class="menu-tab" style="display:none;text-align:left;font-size:13px;background:#111827;padding:10px;border-radius:6px;margin-bottom:10px;">
          <div>• <strong>Günlük Görev 1:</strong> Kadıköy veya İzmit bölgesine paraşütle in</div>
          <div>• <strong>Günlük Görev 2:</strong> Yardım Sandığı (Airdrop) aç ve JNG-90 Bora kuşan</div>
          <div>• <strong>Mevcut Rütbe:</strong> ${profile.rankTitle} (${profile.totalXp} XP)</div>
        </div>

        <div id="tab-net" class="menu-tab" style="display:none;">
          <div class="menu-info-box" style="flex-direction:column;align-items:stretch;gap:5px;font-size:12px;">
            <div>📦 OBB: <strong style="color:#22c55e;">${storage.obbPath}</strong></div>
            <div>📂 Dizin: <strong>${storage.packagePath}</strong></div>
            <div>• <strong>cache (${storage.cacheRange}):</strong> ${storage.cacheMb} MB</div>
            <div>• <strong>files/UserData (${storage.userDataRange}):</strong> ${storage.userDataMb} MB</div>
            <div>• <strong>Maç Kayıtları (${storage.replayPerMatchRange}):</strong> ${replayText}</div>
            <input id="ws-url-input" type="text" placeholder="ws://localhost:3000" style="background:#0d1117;color:#fff;border:1px solid #374151;padding:6px;border-radius:4px;margin-top:4px;" />
          </div>
        </div>

        <button id="btn-start-match" class="btn-primary" style="margin-top:8px;">OPERASYONU BAŞLAT</button>
        <p class="menu-controls-hint">
          <strong>WASD</strong> Hareket • <strong>Sol Tık</strong> Ateş • <strong>Sağ Tık</strong> Dürbün • <strong>G</strong> Bomba • <strong>X</strong> Molotof • <strong>I</strong> Çanta • <strong>O</strong> Hassasiyet
        </p>
      </div>
    `;

    root.appendChild(this.container);

    this.container.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = (btn as HTMLElement).dataset.tab;
        this.container.querySelectorAll('.menu-tab').forEach((el) => ((el as HTMLElement).style.display = 'none'));
        const activeEl = this.container.querySelector(`#tab-${target}`) as HTMLElement;
        if (activeEl) activeEl.style.display = 'block';
      });
    });

    const startBtn = this.container.querySelector('#btn-start-match') as HTMLButtonElement;
    startBtn.addEventListener('click', () => {
      const mode = (this.container.querySelector('#br-mode-select') as HTMLSelectElement).value;
      const camoHex = (this.container.querySelector('#camo-select') as HTMLSelectElement).value;
      const serverUrl = (this.container.querySelector('#ws-url-input') as HTMLInputElement).value.trim();
      this.hide();
      onStartGame({ mode, camoHex, serverUrl });
    });
  }

  public hide(): void { this.container.style.display = 'none'; }
  public show(): void { this.container.style.display = 'flex'; }
}
