export interface InputState {
  moveX: number;
  moveZ: number;
  lookDeltaX: number;
  lookDeltaY: number;
  sprint: boolean;
  jumpPressed: boolean;
  crouchPressed: boolean;
  pronePressed: boolean;
  fireHeld: boolean;
  aimHeld: boolean;
  reloadPressed: boolean;
  interactPressed: boolean;
  cameraTogglePressed: boolean;
}

export class InputManager {
  private readonly keys = new Set<string>();
  private enabled = false;
  private lookDeltaX = 0;
  private lookDeltaY = 0;
  private jumpQueued = false;
  private crouchQueued = false;
  private proneQueued = false;
  private reloadQueued = false;
  private interactQueued = false;
  private cameraToggleQueued = false;
  private fireHeld = false;
  private aimHeld = false;

  public virtualMoveX = 0;
  public virtualMoveZ = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.canvas.tabIndex = 1;
    this.bindDesktopEvents();
  }

  public setEnabled(state: boolean): void {
    this.enabled = state;
    if (state) {
      this.canvas.focus();
      try {
        this.canvas.requestPointerLock();
      } catch {}
    }
  }

  public setVirtualMove(x: number, z: number): void {
    this.virtualMoveX = x;
    this.virtualMoveZ = z;
  }

  public addVirtualLook(dx: number, dy: number): void {
    if (!this.enabled) return;
    this.lookDeltaX += dx;
    this.lookDeltaY += dy;
  }

  public setVirtualFire(val: boolean): void {
    if (this.enabled) this.fireHeld = val;
  }

  public toggleVirtualAim(): void {
    if (this.enabled) this.aimHeld = !this.aimHeld;
  }

  public addLookDelta(dx: number, dy: number): void {
    if (!this.enabled) return;
    this.lookDeltaX += dx;
    this.lookDeltaY += dy;
  }

  public setFireHeld(val: boolean): void {
    if (this.enabled) this.fireHeld = val;
  }

  public triggerJump(): void { if (this.enabled) this.jumpQueued = true; }
  public triggerCrouch(): void { if (this.enabled) this.crouchQueued = true; }
  public triggerProne(): void { if (this.enabled) this.proneQueued = true; }
  public triggerReload(): void { if (this.enabled) this.reloadQueued = true; }
  public triggerInteract(): void { if (this.enabled) this.interactQueued = true; }
  public triggerCameraToggle(): void { if (this.enabled) this.cameraToggleQueued = true; }

  private bindDesktopEvents(): void {
    document.addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.keys.has(e.code)) {
        if (e.code === 'Space') this.jumpQueued = true;
        if (e.code === 'KeyC') this.crouchQueued = true;
        if (e.code === 'KeyZ') this.proneQueued = true;
        if (e.code === 'KeyR') this.reloadQueued = true;
        if (e.code === 'KeyF') this.interactQueued = true;
        if (e.code === 'KeyV') this.cameraToggleQueued = true;
      }
      this.keys.add(e.code);
    });

    document.addEventListener('keyup', (e) => this.keys.delete(e.code));

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      this.canvas.focus();
      if (document.pointerLockElement !== this.canvas) {
        try { this.canvas.requestPointerLock(); } catch {}
      }
      if (e.button === 0) this.fireHeld = true;
      if (e.button === 2) this.aimHeld = true;
    });

    document.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.fireHeld = false;
      if (e.button === 2) this.aimHeld = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    document.addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement === this.canvas || this.fireHeld || this.aimHeld) {
        this.lookDeltaX += e.movementX;
        this.lookDeltaY += e.movementY;
      }
    });
  }

  public poll(): InputState {
    let moveX = this.virtualMoveX;
    let moveZ = this.virtualMoveZ;

    if (this.enabled) {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ -= 1;
    }

    const state: InputState = {
      moveX: Math.max(-1, Math.min(1, moveX)),
      moveZ: Math.max(-1, Math.min(1, moveZ)),
      lookDeltaX: this.lookDeltaX,
      lookDeltaY: this.lookDeltaY,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      jumpPressed: this.jumpQueued,
      crouchPressed: this.crouchQueued,
      pronePressed: this.proneQueued,
      fireHeld: this.fireHeld,
      aimHeld: this.aimHeld,
      reloadPressed: this.reloadQueued,
      interactPressed: this.interactQueued,
      cameraTogglePressed: this.cameraToggleQueued
    };

    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.jumpQueued = false;
    this.crouchQueued = false;
    this.proneQueued = false;
    this.reloadQueued = false;
    this.interactQueued = false;
    this.cameraToggleQueued = false;

    return state;
  }
}
