import { PlatformType } from '../core/GameConfig';
import { HudTelemetry } from '../scenes/BaseScene';
import { InputManager } from '../systems/InputManager';
import { MARMARA_REGIONS } from '../world/MarmaraWorld';

export class MobileControls {
  private readonly hudContainer: HTMLDivElement;
  private readonly cameraBadge: HTMLSpanElement;
  private readonly regionLabel: HTMLSpanElement;
  private readonly zoneLabel: HTMLSpanElement;
  private readonly bottomStats: HTMLDivElement;
  private readonly promptBox: HTMLDivElement;
  private readonly radarCtx: CanvasRenderingContext2D;
  private matchEnded = false;

  constructor(
    root: HTMLElement,
    platform: PlatformType,
    input: InputManager,
    onToggleBag: () => void,
    onThrowGrenade: () => void
  ) {
    this.hudContainer = document.createElement('div');
    this.hudContainer.className = 'ingame-hud hidden';

    this.hudContainer.innerHTML = `
      <div class="hud-top-bar">
        <div class="hud-pill">
          <span id="hud-region">İstanbul</span> | Alan: <span id="hud-zone">2200</span>m
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
          <div style="display:flex;gap:6px;">
            <button id="btn-open-bag" class="hud-action-btn">Çanta (I)</button>
            <button id="btn-toggle-cam" class="hud-action-btn">
              <span id="cam-mode-label">TPS</span> (C)
            </button>
          </div>
          <canvas id="mini-radar" width="132" height="132"
            style="border-radius:50%;border:2px solid #4cc9f0;background:rgba(10,20,28,0.85);">
          </canvas>
        </div>
      </div>
      <div class="crosshair">+</div>
      <div id="hud-prompt" style="position:fixed;top:58%;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.78);color:#fbbf24;padding:6px 14px;border-radius:6px;font-size:13px;display:none;"></div>
      <div id="hud-bottom-stats" style="position:fixed;bottom:16px;left:50%;transform:translateX(-50%);background:rgba(10,15,20,0.82);color:#f3f4f6;padding:8px 16px;border-radius:8px;font-size:13px;border:1px solid rgba(255,255,255,0.12);white-space:nowrap;">
        Can: 100 | Zırh: 50 | MPT-76: 20 / 120
      </div>
      <div id="mobile-touch-layer" class="mobile-controls ${platform === 'mobile' ? '' : 'hidden'}">
        <div id="joystick-zone" class="joystick-zone">
          <div id="joystick-stick" class="joystick-stick"></div>
        </div>
        <div id="look-zone" class="look-zone"></div>
        <div class="mobile-action-buttons">
          <button id="btn-mobile-fire" class="touch-btn" style="background:rgba(220,38,38,0.85);">ATEŞ</button>
          <button id="btn-mobile-aim" class="touch-btn">DÜRBÜN</button>
          <button id="btn-mobile-grenade" class="touch-btn">BOMBA</button>
          <button id="btn-mobile-reload" class="touch-btn">R</button>
          <button id="btn-mobile-interact" class="touch-btn">AL/BİN</button>
          <button id="btn-mobile-jump" class="touch-btn">ATLA</button>
        </div>
      </div>
    `;

    root.appendChild(this.hudContainer);
    this.cameraBadge = this.hudContainer.querySelector('#cam-mode-label') as HTMLSpanElement;
    this.regionLabel = this.hudContainer.querySelector('#hud-region') as HTMLSpanElement;
    this.zoneLabel = this.hudContainer.querySelector('#hud-zone') as HTMLSpanElement;
    this.bottomStats = this.hudContainer.querySelector('#hud-bottom-stats') as HTMLDivElement;
    this.promptBox = this.hudContainer.querySelector('#hud-prompt') as HTMLDivElement;
    const radar = this.hudContainer.querySelector('#mini-radar') as HTMLCanvasElement;
    this.radarCtx = radar.getContext('2d')!;

    this.hudContainer.querySelector('#btn-toggle-cam')?.addEventListener('click', (e) => {
      e.stopPropagation();
      input.triggerCameraToggle();
    });
    this.hudContainer.querySelector('#btn-open-bag')?.addEventListener('click', (e) => {
      e.stopPropagation();
      onToggleBag();
    });
    this.hudContainer.querySelector('#btn-mobile-grenade')?.addEventListener('touchstart', (e) => {
      e.preventDefault();
      onThrowGrenade();
    });

    if (platform === 'mobile') this.setupTouchControls(input);
  }
  private setupTouchControls(input: InputManager): void {
    const joyZone = this.hudContainer.querySelector('#joystick-zone') as HTMLDivElement;
    const joyStick = this.hudContainer.querySelector('#joystick-stick') as HTMLDivElement;
    const lookZone = this.hudContainer.querySelector('#look-zone') as HTMLDivElement;

    let joyId: number | null = null;
    const maxR = 42;

    joyZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const first = e.changedTouches.item(0);
      if (first) joyId = first.identifier;
    });

    joyZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === joyId) {
          const rect = joyZone.getBoundingClientRect();
          const dx = t.clientX - (rect.left + rect.width / 2);
          const dy = t.clientY - (rect.top + rect.height / 2);
          const dist = Math.min(maxR, Math.hypot(dx, dy));
          const ang = Math.atan2(dy, dx);
          joyStick.style.transform = `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist}px)`;
          input.setVirtualMove((Math.cos(ang) * dist) / maxR, -(Math.sin(ang) * dist) / maxR);
        }
      }
    });

    const endJoy = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === joyId) {
          joyId = null;
          joyStick.style.transform = 'translate(0px, 0px)';
          input.setVirtualMove(0, 0);
        }
      }
    };
    joyZone.addEventListener('touchend', endJoy);
    joyZone.addEventListener('touchcancel', endJoy);

    let lookId: number | null = null;
    let lastX = 0;
    let lastY = 0;

    lookZone.addEventListener('touchstart', (e) => {
      const first = e.changedTouches.item(0);
      if (first) {
        lookId = first.identifier;
        lastX = first.clientX;
        lastY = first.clientY;
      }
    });

    lookZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === lookId) {
          input.addVirtualLook((t.clientX - lastX) * 1.8, (t.clientY - lastY) * 1.8);
          lastX = t.clientX;
          lastY = t.clientY;
        }
      }
    });
    lookZone.addEventListener('touchend', () => { lookId = null; });

    const fireBtn = this.hudContainer.querySelector('#btn-mobile-fire') as HTMLButtonElement;
    fireBtn.addEventListener('touchstart', (e) => { e.preventDefault(); input.setVirtualFire(true); });
    fireBtn.addEventListener('touchend', () => input.setVirtualFire(false));

    this.hudContainer.querySelector('#btn-mobile-aim')?.addEventListener('touchstart', (e) => {
      e.preventDefault();
      input.toggleVirtualAim();
    });
    this.hudContainer.querySelector('#btn-mobile-reload')?.addEventListener('touchstart', (e) => {
      e.preventDefault();
      input.triggerReload();
    });
    this.hudContainer.querySelector('#btn-mobile-interact')?.addEventListener('touchstart', (e) => {
      e.preventDefault();
      input.triggerInteract();
    });
    this.hudContainer.querySelector('#btn-mobile-jump')?.addEventListener('touchstart', (e) => {
      e.preventDefault();
      input.triggerJump();
    });
  }

  private drawRadar(data: HudTelemetry): void {
    const ctx = this.radarCtx;
    const size = 132;
    const mid = size / 2;
    const scale = 0.032;

    ctx.clearRect(0, 0, size, size);

    // Red Zone (Kırmızı Bombardıman Alanı)
    const rxRed = mid + (-550 - data.playerX) * scale;
    const ryRed = mid - (-220 - data.playerZ) * scale;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
    ctx.beginPath();
    ctx.arc(rxRed, ryRed, 180 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Mavi Güvenli Bölge Çemberi
    const zx = mid + (-200 - data.playerX) * scale;
    const zy = mid - (0 - data.playerZ) * scale;
    ctx.beginPath();
    ctx.arc(zx, zy, data.zoneRadius * scale, 0, Math.PI * 2);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    for (const r of MARMARA_REGIONS) {
      const rx = mid + (r.x - data.playerX) * scale;
      const ry = mid - (r.z - data.playerZ) * scale;
      ctx.fillStyle = r.isMilitary ? '#f87171' : '#cbd5e1';
      ctx.fillRect(rx - 2, ry - 2, 4, 4);
    }

    ctx.save();
    ctx.translate(mid, mid);
    ctx.rotate(data.playerYaw);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4, 5);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  public updateTelemetry(data: HudTelemetry): void {
    if (data.health <= 0 && !this.matchEnded) {
      this.matchEnded = true;
      document.exitPointerLock?.();
      this.hudContainer.innerHTML = `
        <div style="position:fixed;inset:0;background:rgba(10,12,16,0.92);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font-family:sans-serif;z-index:50;">
          <h1 style="color:#f87171;margin:0;">ELENDİN!</h1>
          <div>Bölge: <strong>${data.regionLabel}</strong></div>
          <button onclick="location.reload()" style="padding:12px 24px;background:#22c55e;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">YENİ MAÇA BAŞLA</button>
        </div>
      `;
      return;
    }

    this.regionLabel.textContent = data.regionLabel;
    this.zoneLabel.textContent = String(data.zoneRadius);
    this.bottomStats.textContent = data.vehicleLabel
      ? `${data.vehicleLabel} | Can: ${data.health} | Zırh: ${data.armor}`
      : `Can: ${data.health} | Zırh: ${data.armor} | ${data.weaponName}: ${data.ammoText}`;

    if (data.promptText) {
      this.promptBox.style.display = 'block';
      this.promptBox.textContent = data.promptText;
    } else {
      this.promptBox.style.display = 'none';
    }

    this.drawRadar(data);
  }

  public setCameraLabel(mode: 'FPS' | 'TPS'): void { this.cameraBadge.textContent = mode; }
  public show(): void { this.hudContainer.classList.remove('hidden'); }
}
