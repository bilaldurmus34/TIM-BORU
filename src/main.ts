import './style.css';
import { EngineManager } from './core/EngineManager';
import { GameConfig } from './core/GameConfig';
import { BaseScene } from './scenes/BaseScene';
import { InputManager } from './systems/InputManager';
import { InventoryModal } from './ui/InventoryModal';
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
  let invModal: InventoryModal | null = null;

  const baseScene = new BaseScene(
    engine,
    inputManager,
    platform === 'mobile',
    (mode) => hud?.setCameraLabel(mode),
    (telemetry) => hud?.updateTelemetry(telemetry)
  );

  invModal = new InventoryModal(uiRoot, {
    onUseItem: (item) => {
      if (item.effectType === 'heal') baseScene.combat.health = Math.min(100, baseScene.combat.health + item.effectValue);
      else baseScene.combat.armor = Math.min(100, baseScene.combat.armor + item.effectValue);
    },
    onSelectWeapon: (idx) => baseScene.selectWeaponSlot(idx),
    getCurrentWeaponIndex: () => baseScene.combat.weaponIndex,
    getStatsText: () => `Can: ${Math.round(baseScene.combat.health)} | Zırh: ${Math.round(baseScene.combat.armor)}`
  });

  hud = new MobileControls(
    uiRoot,
    platform,
    inputManager,
    () => invModal?.toggle(),
    () => baseScene.throwPlayerGrenade()
  );

  new MainMenu(uiRoot, platform, engineManager.getBackend(), (_mode) => {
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
