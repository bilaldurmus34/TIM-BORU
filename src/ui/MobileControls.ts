import { PlatformType } from '../core/GameConfig';
import { InputManager } from '../systems/InputManager';

export class MobileControls {
  private readonly hudContainer: HTMLDivElement;
  private readonly cameraBadge: HTMLSpanElement;

  constructor(root: HTMLElement, platform: PlatformType, input: InputManager) {
    this.hudContainer = document.createElement('div');
    this.hudContainer.className = 'ingame-hud hidden';

    this.hudContainer.innerHTML = `
      <div class="hud-top-bar">
        <div class="hud-pill">TİM-BÖRÜ • Altyapı Testi</div>
        <button id="btn-toggle-cam" class="hud-action-btn">Kamera: <span id="cam-mode-label">TPS</span> (C)</button>
      </div>
      <div class="crosshair">+</div>
      <div id="mobile-touch-layer" class="mobile-controls ${platform === 'mobile' ? '' : 'hidden'}">
        <div id="joystick-zone" class="joystick-zone">
          <div id="joystick-stick" class="joystick-stick"></div>
        </div>
        <div id="look-zone" class="look-zone"></div>
        <div class="mobile-action-buttons">
          <button id="btn-mobile-sprint" class="touch-btn">KOŞ</button>
          <button id="btn-mobile-jump" class="touch-btn">ZIPLA</button>
        </div>
      </div>
    `;

    root.appendChild(this.hudContainer);
    this.cameraBadge = this.hudContainer.querySelector('#cam-mode-label') as HTMLSpanElement;

    const camBtn = this.hudContainer.querySelector('#btn-toggle-cam') as HTMLButtonElement;
    camBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      input.triggerCameraToggle();
    });

    if (platform === 'mobile') {
      this.setupTouchControls(input);
    }
  }

  private setupTouchControls(input: InputManager): void {
    const joyZone = this.hudContainer.querySelector('#joystick-zone') as HTMLDivElement;
    const joyStick = this.hudContainer.querySelector('#joystick-stick') as HTMLDivElement;
    const lookZone = this.hudContainer.querySelector('#look-zone') as HTMLDivElement;
    const jumpBtn = this.hudContainer.querySelector('#btn-mobile-jump') as HTMLButtonElement;
    const sprintBtn = this.hudContainer.querySelector('#btn-mobile-sprint') as HTMLButtonElement;

    let joyTouchId: number | null = null;
    const maxRadius = 42;

    joyZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const touch = e.changedTouches[0];
      joyTouchId = touch.identifier;
    });

    joyZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === joyTouchId) {
          const rect = joyZone.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dx = t.clientX - cx;
          const dy = t.clientY - cy;
          const dist = Math.min(maxRadius, Math.hypot(dx, dy));
          const angle = Math.atan2(dy, dx);

          const offsetX = Math.cos(angle) * dist;
          const offsetY = Math.sin(angle) * dist;
          joyStick.style.transform = `translate(${offsetX}px, ${offsetY}px)`;

          input.setVirtualMove(offsetX / maxRadius, -(offsetY / maxRadius));
        }
      }
    });

    const resetJoystick = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === joyTouchId) {
          joyTouchId = null;
          joyStick.style.transform = 'translate(0px, 0px)';
          input.setVirtualMove(0, 0);
        }
      }
    };

    joyZone.addEventListener('touchend', resetJoystick);
    joyZone.addEventListener('touchcancel', resetJoystick);

    // Sağ ekran dokunmatik kamera bakışı
    let lookTouchId: number | null = null;
    let lastLookX = 0;
    let lastLookY = 0;

    lookZone.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      lookTouchId = t.identifier;
      lastLookX = t.clientX;
      lastLookY = t.clientY;
    });

    lookZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === lookTouchId) {
          const dx = (t.clientX - lastLookX) * 1.8;
          const dy = (t.clientY - lastLookY) * 1.8;
          lastLookX = t.clientX;
          lastLookY = t.clientY;
          input.addVirtualLook(dx, dy);
        }
      }
    });

    lookZone.addEventListener('touchend', (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === lookTouchId) {
          lookTouchId = null;
        }
      }
    });

    jumpBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      input.triggerJump();
    });

    sprintBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      input.setVirtualSprint(true);
    });

    sprintBtn.addEventListener('touchend', () => {
      input.setVirtualSprint(false);
    });
  }

  public setCameraLabel(mode: 'FPS' | 'TPS'): void {
    this.cameraBadge.textContent = mode;
  }

  public show(): void {
    this.hudContainer.classList.remove('hidden');
  }
}
