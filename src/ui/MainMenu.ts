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
    this.container.style.cssText =
      'pointer-events:auto;position:fixed;inset:0;display:flex;flex-direction:column;justify-content:space-between;padding:18px 24px;background:radial-gradient(circle at 55% 45%, rgba(10,15,24,0.12) 20%, rgba(6,10,16,0.84) 100%);color:#f8fafc;font-family:sans-serif;z-index:40;';

    const platformLabel = platform === 'pc' ? 'PC SUNUCU HAVUZU' : 'MOBİL SUNUCU HAVUZU';
    const profile = AssetPackAndDataManager.getProfileData();
    const storage = AssetPackAndDataManager.getStorageReport();

    this.container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div style="background:rgba(12,18,28,0.88);border:1px solid rgba(250,204,21,0.45);padding:8px 14px;border-radius:8px;">
          <div style="font-size:19px;font-weight:900;letter-spacing:2px;color:#facc15;">${GameConfig.GAME_TITLE}</div>
          <div style="font-size:11px;color:#94a3b8;">SEZON 1: MARMARA • ${backend} • ${platformLabel}</div>
        </div>

        <div style="display:flex;gap:8px;background:rgba(12,18,28,0.88);padding:6px;border-radius:8px;border:1px solid rgba(255,255,255,0.14);">
          <button class="pubg-tab" data-panel="none" style="padding:7px 14px;background:#facc15;color:#090c10;font-weight:bold;border:none;border-radius:5px;cursor:pointer;">LOBİ</button>
          <button class="pubg-tab" data-panel="gear" style="padding:7px 14px;background:#1e293b;color:#f8fafc;border:none;border-radius:5px;cursor:pointer;">ENVANTER</button>
          <button class="pubg-tab" data-panel="missions" style="padding:7px 14px;background:#1e293b;color:#f8fafc;border:none;border-radius:5px;cursor:pointer;">GÖREVLER</button>
          <button class="pubg-tab" data-panel="data" style="padding:7px 14px;background:#1e293b;color:#f8fafc;border:none;border-radius:5px;cursor:pointer;">DATA & OBB</button>
        </div>

        <div style="background:rgba(12,18,28,0.88);border:1px solid #334155;padding:8px 14px;border-radius:8px;font-size:12px;text-align:right;">
          <div>🎖️ <strong>${profile.callsign}</strong> • <span style="color:#38bdf8;">${profile.rankTitle}</span></div>
          <div>⚔️ Leş: <strong>${profile.totalKills}</strong> • 🏆 1.lik: <strong>${profile.wins}</strong> • ${profile.totalXp} XP</div>
        </div>
      </div>

      <div id="lobby-drawer" style="align-self:flex-end;width:340px;max-width:92vw;background:rgba(12,18,28,0.92);border:1px solid #334155;border-radius:10px;padding:14px;display:none;font-size:12px;"></div>

      <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:14px;">
        <div style="display:flex;flex-direction:column;gap:8px;background:rgba(12,18,28,0.9);padding:14px;border-radius:10px;border:1px solid rgba(250,204,21,0.4);min-width:260px;">
          <div style="display:flex;justify-content:space-between;font-size:12px;color:#cbd5e1;">
            <span>HARİTA: <strong>MARMARA - KARADENİZ</strong></span>
            <span>TPP / FPP</span>
          </div>
          <select id="br-mode-select" style="background:#1e293b;color:#fff;border:1px solid #475569;padding:7px;border-radius:5px;font-weight:bold;">
            <option value="squad">TAKIMLI (SQUAD - 4 KİŞİ)</option>
            <option value="duo">İKİLİ (DUO)</option>
            <option value="solo">TEKLİ (SOLO)</option>
          </select>
          <button id="btn-start-match" style="padding:14px 28px;background:linear-gradient(180deg,#facc15,#eab308);color:#090c10;font-size:18px;font-weight:900;letter-spacing:1.5px;border:none;border-radius:7px;cursor:pointer;box-shadow:0 4px 18px rgba(250,204,21,0.45);">
            ▶ BAŞLAT
          </button>
        </div>

        <div style="background:rgba(12,18,28,0.82);padding:10px 14px;border-radius:8px;font-size:11px;color:#cbd5e1;max-width:460px;">
          <strong>KONTROLLER:</strong> [WASD] Koş • [Sol Tık] Ateş • [Sağ Tık] Dürbün • [F] Namaz Kıl / Araç / Kapı • [K] İHA • [H] SİHA • [O] Hassasiyet
        </div>
      </div>
    `;

    root.appendChild(this.container);
    const drawer = this.container.querySelector('#lobby-drawer') as HTMLDivElement;

    this.container.querySelectorAll('.pubg-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const panel = (btn as HTMLElement).dataset.panel;
        if (panel === 'none') {
          drawer.style.display = 'none';
          return;
        }
        drawer.style.display = 'block';
        if (panel === 'gear') {
          drawer.innerHTML = `<strong>TEÇHİZAT & SİLAH KOMBİNASYONU</strong><p>1: <strong>MPT-76</strong> • 2: <strong>MP5 Susturuculu</strong> • 3: <strong>JNG-90 Bora</strong></p>`;
        } else if (panel === 'missions') {
          drawer.innerHTML = `<strong>GÜNLÜK & SEZON GÖREVLERİ</strong><p>• Sultanahmet Camii'nin içine gir ve cemaatle namaz kıl (+100 Enerji)<br/>• Kadıköy veya Üsküdar'da 3 rakip ele</p>`;
        } else {
          drawer.innerHTML = `<strong>ANDROID DATA & OBB DURUMU</strong><p>OBB: ${storage.obbPath}<br/>cache: ${storage.cacheMb} MB (${storage.cacheRange})<br/>UserData: ${storage.userDataMb} MB (${storage.userDataRange})</p>`;
        }
      });
    });

    const startBtn = this.container.querySelector('#btn-start-match') as HTMLButtonElement;
    startBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const mode = (this.container.querySelector('#br-mode-select') as HTMLSelectElement).value;
      onStartGame({ mode, camoHex: '#3d4f38', serverUrl: '' });
      setTimeout(() => this.hide(), 10);
    });
  }

  public hide(): void {
    this.container.style.display = 'none';
    this.container.remove();
    const canvas = document.getElementById('renderCanvas') as HTMLCanvasElement | null;
    if (canvas) {
      canvas.focus();
      try { canvas.requestPointerLock(); } catch {}
    }
  }

  public show(): void {
    this.container.style.display = 'flex';
  }
}
