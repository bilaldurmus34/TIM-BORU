import './style.css';
import { EngineManager } from './core/EngineManager';
import { GameConfig } from './core/GameConfig';
import { BaseScene } from './scenes/BaseScene';
import { InputManager } from './systems/InputManager';
import { MainMenu } from './ui/MainMenu';
import { MobileControls } from './ui/MobileControls';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('renderCanvas') as HTMLCanvasElement;
  const uiRoot = document.getElementById('ui-root') as HTMLElement;

  const platform = GameConfig.detectPlatform();
  const engineManager = new EngineManager(canvas);
  const engine = await engineManager.initialize();

  const inputManager = new InputManager(canvas);
  let hud: MobileControls | null = null;

  const baseScene = new BaseScene(engine, inputManager, (mode) => {
    hud?.setCameraLabel(mode);
  });

  hud = new MobileControls(uiRoot, platform, inputManager);

  new MainMenu(uiRoot, platform, engineManager.getBackend(), () => {
    inputManager.setEnabled(true);
    hud?.show();
  });

  engine.runRenderLoop(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.1);
    baseScene.update(dt);
    baseScene.getScene().render();
  });
}

bootstrap().catch((err) => {
  console.error('TİM-BÖRÜ başlatma hatası:', err);
});
