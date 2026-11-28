export type PlatformType = 'pc' | 'mobile';
export type CameraPerspective = 'FPS' | 'TPS';
export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export interface PlayerConfig {
  walkSpeed: number;
  sprintSpeed: number;
  jumpForce: number;
  gravity: number;
  eyeHeight: number;
}

export class GameConfig {
  public static readonly GAME_TITLE = 'TİM-BÖRÜ';
  public static readonly VERSION = '0.1.0-alpha';

  public static readonly PLAYER: PlayerConfig = {
    walkSpeed: 5.2,
    sprintSpeed: 8.6,
    jumpForce: 6.5,
    gravity: -18.0,
    eyeHeight: 1.65
  };

  public static detectPlatform(): PlatformType {
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const isSmallScreen = window.innerWidth <= 1024;
    return hasTouch && isSmallScreen ? 'mobile' : 'pc';
  }
}
