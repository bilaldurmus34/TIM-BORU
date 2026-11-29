import './style.css';
import { EngineManager } from './core/EngineManager';
import { GameConfig } from './core/GameConfig';
import { SoundEngine } from './core/SoundEngine';
import { BaseScene } from './scenes/BaseScene';
import { InputManager } from './systems/InputManager';
import { RadioAndKillstreak } from './systems/RadioAndKillstreak';
import { RadioCommWheel } from './systems/RadioCommWheel';
import { InventoryModal } from './ui/InventoryModal';
import { KillFeedAndEmotes } from './ui/KillFeedAndEmotes';
import { MainMenu } from './ui/MainMenu';
import { MatchSummaryOverlay } from './ui/MatchSummaryOverlay';
import { MobileControls } from './ui/MobileControls';
import { SeasonPassAndLeaderboard } from './ui/SeasonPassAndLeaderboard';
import { SettingsModal } from './ui/SettingsModal';
import { TacticalControlBar } from './ui/TacticalControlBar';
import { TacticalOverlays } from './ui/TacticalOverlays';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('renderCanvas') as HTMLCanvasElement;
  const uiRoot = document.getElementById('ui-root') as HTMLElement;

  const platform = GameConfig.detectPlatform();
  const engineManager = new EngineManager(canvas);
  const engine = await engineManager.initialize();

  const sound = new SoundEngine();
  const inputManager = new InputManager(canvas);
  const overlays = new TacticalOverlays(uiRoot);
  const radio = new RadioAndKillstreak(uiRoot);
  const killFeed = new KillFeedAndEmotes(uiRoot);
  const summary = new MatchSummaryOverlay(uiRoot);
  new RadioCommWheel(uiRoot, radio);
  new SeasonPassAndLeaderboard(uiRoot);
  new SettingsModal(uiRoot);
  new TacticalControlBar(uiRoot, platform === 'mobile');

  let hud: MobileControls | null = null;
  let invModal: InventoryModal | null = null;

  const baseScene = new BaseScene(
    engine,
    inputManager,
    uiRoot,
    platform === 'mobile',
    radio,
    killFeed,
    (mode) => hud?.setCameraLabel(mode),
    (telemetry) => {
      hud?.updateTelemetry(telemetry);
      overlays.setScopeVisible(telemetry.isAiming && telemetry.dropPhase === 'landed');
      overlays.updateFullMap(telemetry.playerX, telemetry.playerZ, telemetry.zoneRadius);

      if (telemetry.health <= 0) {
        summary.showResult(false, telemetry.kills, telemetry.regionLabel, telemetry.survivalSec);
      } else if (telemetry.alive === 1 && telemetry.kills > 0) {
        summary.showResult(true, telemetry.kills, telemetry.regionLabel, telemetry.survivalSec);
      }
    },
    (dmg, isHead) => overlays.flashHitmarker(dmg, isHead)
  );

  invModal = new InventoryModal(uiRoot, {
    onUseItem: (item) => {
      if (item.effectType === 'heal') {
        baseScene.combat.health = Math.min(100, baseScene.combat.health + item.effectValue);
      } else {
        baseScene.combat.armor = Math.min(100, baseScene.combat.armor + item.effectValue);
      }
    },
    onSelectWeapon: (idx) => {
      baseScene.selectWeaponSlot(idx);
      sound.playReload();
    },
    getCurrentWeaponIndex: () => baseScene.combat.weaponIndex,
    getStatsText: () =>
      `Can: ${Math.round(baseScene.combat.health)} | Zırh: ${Math.round(baseScene.combat.armor)} | Enerji: %${Math.round(baseScene.consumables.energy)}`
  });

  hud = new MobileControls(
    uiRoot,
    platform,
    inputManager,
    () => invModal?.toggle(),
    () => {
      baseScene.throwPlayerGrenade();
      setTimeout(() => sound.playExplosion(), 3000);
    }
  );

  new MainMenu(uiRoot, platform, engineManager.getBackend(), () => {
    inputManager.setEnabled(true);
    hud?.show();
  });

  window.addEventListener('mousedown', (e) => {
    if (e.button === 0 && document.pointerLockElement && baseScene.combat.ammoInMag > 0) {
      sound.playGunshot(baseScene.combat.weaponIndex === 2);
    }
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyR') sound.playReload();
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
