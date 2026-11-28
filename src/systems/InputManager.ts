export interface InputState {
  moveX: number;
  moveZ: number;
  lookDeltaX: number;
  lookDeltaY: number;
  sprint: boolean;
  jumpPressed: boolean;
  cameraTogglePressed: boolean;
}

export class InputManager {
  private keys = new Set<string>();
  private virtualMove = { x: 0, z: 0 };
  private virtualLook = { x: 0, y: 0 };
  private mouseLook = { x: 0, y: 0 };
  private virtualSprint = false;
  private jumpQueued = false;
  private cameraToggleQueued = false;
  private isPointerLocked = false;
  private enabled = false;
  private readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.bindEvents();
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('click', this.onCanvasClick);
  }

  public setEnabled(state: boolean): void {
    this.enabled = state;
    if (!state && document.pointerLockElement === this.canvas) {
      document.exitPointerLock();
    }
  }

  private onCanvasClick = (): void => {
    if (!this.enabled) return;
    if (!('ontouchstart' in window) && document.pointerLockElement !== this.canvas) {
      this.canvas.requestPointerLock?.();
    }
  };

  private onPointerLockChange = (): void => {
    this.isPointerLocked = document.pointerLockElement === this.canvas;
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.enabled || !this.isPointerLocked) return;
    this.mouseLook.x += e.movementX;
    this.mouseLook.y += e.movementY;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.enabled) return;

    if (!this.keys.has(e.code)) {
      if (e.code === 'Space') {
        this.jumpQueued = true;
      }
      if (e.code === 'KeyC') {
        this.cameraToggleQueued = true;
      }
    }

    this.keys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  // Mobil sanal kontrollerden gelen girdiler
  public setVirtualMove(x: number, z: number): void {
    this.virtualMove.x = Math.max(-1, Math.min(1, x));
    this.virtualMove.z = Math.max(-1, Math.min(1, z));
  }

  public addVirtualLook(dx: number, dy: number): void {
    this.virtualLook.x += dx;
    this.virtualLook.y += dy;
  }

  public setVirtualSprint(active: boolean): void {
    this.virtualSprint = active;
  }

  public triggerJump(): void {
    if (this.enabled) this.jumpQueued = true;
  }

  public triggerCameraToggle(): void {
    if (this.enabled) this.cameraToggleQueued = true;
  }

  public poll(): InputState {
    let moveX = this.virtualMove.x;
    let moveZ = this.virtualMove.z;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ -= 1;

    const length = Math.hypot(moveX, moveZ);
    if (length > 1) {
      moveX /= length;
      moveZ /= length;
    }

    const state: InputState = {
      moveX,
      moveZ,
      lookDeltaX: this.mouseLook.x + this.virtualLook.x,
      lookDeltaY: this.mouseLook.y + this.virtualLook.y,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualSprint,
      jumpPressed: this.jumpQueued,
      cameraTogglePressed: this.cameraToggleQueued
    };

    // Tek karelik (frame) deltaları sıfırla
    this.mouseLook.x = 0;
    this.mouseLook.y = 0;
    this.virtualLook.x = 0;
    this.virtualLook.y = 0;
    this.jumpQueued = false;
    this.cameraToggleQueued = false;

    return state;
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('click', this.onCanvasClick);
  }
}
