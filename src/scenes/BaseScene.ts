import { Color3, Color4, Engine, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3, WebGPUEngine } from '@babylonjs/core';
import { GameConfig } from '../core/GameConfig';
import { PerformanceManager } from '../core/PerformanceManager';
import { RealisticAtmosphere } from '../core/RealisticAtmosphere';
import { SettingsStore } from '../core/SettingsStore';
import { TurkishVoiceAnnouncer } from '../core/TurkishVoiceAnnouncer';
import { UltraHdShaders } from '../core/UltraHdShaders';
import { UnrealLightingAndGI } from '../core/UnrealLightingAndGI';
import { SoldierModel } from '../player/SoldierModel';
import { AdvancedBallistics } from '../systems/AdvancedBallistics';
import { CameraRig } from '../systems/CameraRig';
import { CombatAndVehicles } from '../systems/CombatAndVehicles';
import { CombatFeedback } from '../systems/CombatFeedback';
import { DropPhase, DropSystem } from '../systems/DropSystem';
import { EnemySquadSystem } from '../systems/EnemySquadSystem';
import { FootstepAndShellFx } from '../systems/FootstepAndShellFx';
import { InputManager } from '../systems/InputManager';
import { KnockdownAndRevive } from '../systems/KnockdownAndRevive';
import { RadioAndKillstreak } from '../systems/RadioAndKillstreak';
import { ServerAuthorityContract } from '../systems/ServerAuthorityContract';
import { SquadAndBotAI } from '../systems/SquadAndBotAI';
import { SurvivalConsumables } from '../systems/SurvivalConsumables';
import { TacticalDroneAndSonar } from '../systems/TacticalDroneAndSonar';
import { TacticalGadgetsAndMines } from '../systems/TacticalGadgetsAndMines';
import { TacticalMechanics } from '../systems/TacticalMechanics';
import { ThrowablesAndTraps } from '../systems/ThrowablesAndTraps';
import { WeaponAttachments } from '../systems/WeaponAttachments';
import { KillFeedAndEmotes } from '../ui/KillFeedAndEmotes';
import { TacticalMapPingsAndClock } from '../ui/TacticalMapPingsAndClock';
import { CityDetailsAndProps } from '../world/CityDetailsAndProps';
import { ContinuousHighwayNetwork } from '../world/ContinuousHighwayNetwork';
import { DynamicGlbWorldLoader } from '../world/DynamicGlbWorldLoader';
import { DynamicWeatherAndTime } from '../world/DynamicWeatherAndTime';
import { EnvironmentPropsAndTerrainDetail } from '../world/EnvironmentPropsAndTerrainDetail';
import { HelicopterAndAirSupport } from '../world/HelicopterAndAirSupport';
import { InteractiveDoorsAndGlass } from '../world/InteractiveDoorsAndGlass';
import { InteractiveGlbLootSystem } from '../world/InteractiveGlbLootSystem';
import { IstanbulArchitecture } from '../world/IstanbulArchitecture';
import { LandmarksAndProps } from '../world/LandmarksAndProps';
import { LivingWorldTrafficAndBirds } from '../world/LivingWorldTrafficAndBirds';
import { MarmaraWorld } from '../world/MarmaraWorld';
import { MosqueWorshipAndAdhan } from '../world/MosqueWorshipAndAdhan';
import { RealisticTrafficAndVehicles } from '../world/RealisticTrafficAndVehicles';
import { SeaAndAirTraffic } from '../world/SeaAndAirTraffic';

export interface HudTelemetry {
  regionLabel: string;
  health: number;
  armor: number;
  energy: number;
  weaponName: string;
  ammoText: string;
  alive: number;
  kills: number;
  zoneRadius: number;
  vehicleLabel: string;
  promptText: string;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  dropPhase: DropPhase;
  isAiming: boolean;
  survivalSec: number;
}
export class BaseScene {
  private readonly scene: Scene;
  private readonly atmosphere: RealisticAtmosphere;
  private readonly unrealGI: UnrealLightingAndGI;
  private readonly weather: DynamicWeatherAndTime;
  private readonly world: MarmaraWorld;
  private readonly landmarks: LandmarksAndProps;
  private readonly mosqueSys: MosqueWorshipAndAdhan;
  private readonly doorsAndGlass: InteractiveDoorsAndGlass;
  private readonly glbLootSys: InteractiveGlbLootSystem;
  private readonly authority: ServerAuthorityContract;
  private readonly traffic: SeaAndAirTraffic;
  private readonly livingWorld: LivingWorldTrafficAndBirds;
  private readonly realTraffic: RealisticTrafficAndVehicles;
  private readonly airSupport: HelicopterAndAirSupport;
  private readonly voice: TurkishVoiceAnnouncer;
  public readonly combat: CombatAndVehicles;
  public readonly attachments: WeaponAttachments;
  public readonly consumables: SurvivalConsumables;
  private readonly tactical: TacticalMechanics;
  private readonly gadgets: TacticalGadgetsAndMines;
  private readonly throwables: ThrowablesAndTraps;
  private readonly ballistics: AdvancedBallistics;
  private readonly allySquad: SquadAndBotAI;
  private readonly droneSonar: TacticalDroneAndSonar;
  private readonly reviveSys: KnockdownAndRevive;
  private readonly feedback: CombatFeedback;
  private readonly shellFx: FootstepAndShellFx;
  private readonly enemies: EnemySquadSystem;
  private readonly perf: PerformanceManager;
  private readonly playerRoot: TransformNode;
  private readonly soldier: SoldierModel;
  private readonly cameraRig: CameraRig;
  private readonly dropSystem: DropSystem;
  private readonly input: InputManager;
  private readonly killFeed: KillFeedAndEmotes;
  private readonly pingClock: TacticalMapPingsAndClock;

  private stance: 'stand' | 'crouch' | 'prone' = 'stand';
  private leanDir = 0;
  private singleShotLock = false;
  private radioIdx = 0;
  private verticalVelocity = 0;
  private isGrounded = false;
  private onPerspectiveChange?: (mode: 'FPS' | 'TPS') => void;
  private onHudUpdate?: (data: HudTelemetry) => void;
  private onHitmarker?: (dmg: number, isHead: boolean) => void;

  constructor(
    engine: Engine | WebGPUEngine,
    input: InputManager,
    uiRoot: HTMLElement,
    isMobile: boolean,
    radio: RadioAndKillstreak,
    killFeed: KillFeedAndEmotes,
    onPerspectiveChange?: (m: 'FPS' | 'TPS') => void,
    onHudUpdate?: (d: HudTelemetry) => void,
    onHitmarker?: (dmg: number, isHead: boolean) => void
  ) {
    this.input = input;
    this.killFeed = killFeed;
    this.onPerspectiveChange = onPerspectiveChange;
    this.onHudUpdate = onHudUpdate;
    this.onHitmarker = onHitmarker;

    this.scene = new Scene(engine);
    this.scene.clearColor = new Color4(0.45, 0.65, 0.85, 1.0);
    this.atmosphere = new RealisticAtmosphere(this.scene);
    this.unrealGI = new UnrealLightingAndGI(this.scene);
    this.weather = new DynamicWeatherAndTime(this.scene, this.atmosphere.sunLight);
    this.perf = new PerformanceManager(engine, this.scene, isMobile);
    this.voice = new TurkishVoiceAnnouncer();
    this.authority = new ServerAuthorityContract();

    this.world = new MarmaraWorld(this.scene);
    this.landmarks = new LandmarksAndProps(this.scene, this.world);
    this.doorsAndGlass = new InteractiveDoorsAndGlass(this.scene, this.world);
    new CityDetailsAndProps(this.scene, this.world);
    new IstanbulArchitecture(this.scene, this.world);
    new DynamicGlbWorldLoader(this.scene, this.world);
    this.glbLootSys = new InteractiveGlbLootSystem(this.scene, this.world);
    new ContinuousHighwayNetwork(this.scene, this.world);
    new EnvironmentPropsAndTerrainDetail(this.scene, this.world);
    this.realTraffic = new RealisticTrafficAndVehicles(this.scene, this.world);
    this.mosqueSys = new MosqueWorshipAndAdhan(this.scene, this.world);
    this.traffic = new SeaAndAirTraffic(this.scene);
    this.livingWorld = new LivingWorldTrafficAndBirds(this.scene, this.world);
    this.airSupport = new HelicopterAndAirSupport(this.scene, this.world);

    this.combat = new CombatAndVehicles(this.scene, this.world);
    this.attachments = new WeaponAttachments();
    this.consumables = new SurvivalConsumables();
    this.tactical = new TacticalMechanics(this.scene, this.world);
    this.gadgets = new TacticalGadgetsAndMines(this.scene);
    this.throwables = new ThrowablesAndTraps(this.scene);
    this.ballistics = new AdvancedBallistics();
    this.allySquad = new SquadAndBotAI(this.scene, this.world);
    this.droneSonar = new TacticalDroneAndSonar(this.scene);
    this.reviveSys = new KnockdownAndRevive();
    this.feedback = new CombatFeedback(this.scene);
    this.shellFx = new FootstepAndShellFx(this.scene);
    this.enemies = new EnemySquadSystem(this.scene, this.world);
    this.pingClock = new TacticalMapPingsAndClock(this.scene, uiRoot);

    this.playerRoot = new TransformNode('playerRoot', this.scene);
    this.playerRoot.position = new Vector3(-1850, 256, -150);
    this.soldier = new SoldierModel(this.scene, this.playerRoot, (meshes) => {
      meshes.forEach((m) => this.atmosphere.addShadowCaster(m));
    });

    this.cameraRig = new CameraRig(this.scene, this.playerRoot);
    new UltraHdShaders(this.scene, this.cameraRig.getCamera(), isMobile);
    this.dropSystem = new DropSystem(this.scene, this.playerRoot);
    this.soldier.setPerspective('TPS', this.cameraRig.getCamera());
    this.world.updateChunks(this.playerRoot.position, this.perf.viewRadius);
    this.bindKeys(radio);
  }
  private bindKeys(radio: RadioAndKillstreak): void {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyG' && this.dropSystem.phase === 'landed') this.throwPlayerGrenade();
      if (e.code === 'KeyZ' && this.dropSystem.phase === 'landed') {
        this.gadgets.plantProximityMine(this.playerRoot.position);
        radio.showMessage('💣 Yakınlık Mayını Döşendi!', '#ef4444');
      }
      if (e.code === 'KeyP' && this.dropSystem.phase === 'landed') {
        this.gadgets.deployPortableShield(this.playerRoot.position, this.cameraRig.getYaw());
        radio.showMessage('🛡️ Portatif Çelik Siper Kuruldu!', '#38bdf8');
      }
      if (e.code === 'KeyL' && this.dropSystem.phase === 'landed') {
        this.pingClock.placeWorldPing(this.cameraRig.getCamera());
        radio.showMessage('📍 Hedef Noktası İşaretlendi!', '#22c55e');
      }
      if (e.code === 'KeyK' && this.dropSystem.phase === 'landed') {
        const count = this.droneSonar.triggerReconScan(
          this.playerRoot.position,
          this.enemies.bots.map((b) => b.root.position)
        );
        if (count >= 0) {
          radio.showMessage(`🛸 İHA: 260m içinde ${count} rakip tespit edildi!`, '#38bdf8');
          this.voice.speak(`Keşif uçağı ${count} düşman tespit etti.`);
        } else {
          radio.showMessage(`⏳ İHA Hazırlanıyor (${this.droneSonar.getCooldownSec()} sn)`, '#94a3b8');
        }
      }
      if (e.code === 'KeyX' && this.dropSystem.phase === 'landed') {
        const cam = this.cameraRig.getCamera();
        this.throwables.throwMolotov(cam.globalPosition, cam.getDirection(Vector3.Forward()));
        radio.showMessage('🔥 Molotof Kokteyli Atıldı!', '#fb923c');
      }
      if (e.code === 'KeyU' && this.dropSystem.phase === 'landed') {
        const cam = this.cameraRig.getCamera();
        this.throwables.throwFlashbang(cam.globalPosition, cam.getDirection(Vector3.Forward()), () => {
          this.killFeed.triggerFlashbangEffect();
        });
        radio.showMessage('⚡ Flaş Bombası Atıldı!');
      }
      if (e.code === 'KeyV' && this.dropSystem.phase === 'landed') {
        this.attachments.deploySmokeScreen(this.scene, this.playerRoot.position);
        radio.showMessage('💨 Sis Bombası Atıldı!');
      }
      if (e.code === 'KeyN') radio.showMessage(`🌤️ Zaman: ${this.weather.cycleTimePreset()}`);
      if (e.code === 'KeyB') radio.showMessage(`🔫 Mod: ${this.attachments.toggleFireMode()}`);
      if (e.code === 'KeyT') radio.showMessage(`🔭 Dürbün: ${this.attachments.cycleScope()}`);
      if (e.code === 'KeyY') radio.sendRadioCall(this.radioIdx++);
      if (e.code === 'KeyH' && this.dropSystem.phase === 'landed') {
        radio.callAirstrike(this.scene, this.cameraRig.getCamera(), this.combat.kills, (pos) => {
          this.triggerExplosionAt(pos, 16);
        });
      }
      if (e.code === 'Digit4' && this.consumables.usePainkiller()) radio.showMessage('💊 Ağrı Kesici (+60 Enerji)', '#fb923c');
      if (e.code === 'Digit5' && this.consumables.useEnergyDrink()) radio.showMessage('⚡ Enerji İçeceği (+40 Enerji)', '#fb923c');
      if (e.code === 'KeyQ') this.leanDir = this.leanDir === -1 ? 0 : -1;
      if (e.code === 'KeyE') this.leanDir = this.leanDir === 1 ? 0 : 1;
      if (e.code === 'Digit1') this.selectWeaponSlot(0);
      if (e.code === 'Digit2') this.selectWeaponSlot(1);
      if (e.code === 'Digit3') this.selectWeaponSlot(2);
    });
  }

  private triggerExplosionAt(pos: Vector3, radius: number): void {
    const blast = MeshBuilder.CreateSphere('expSphere', { diameter: radius }, this.scene);
    blast.position.copyFrom(pos);
    const mat = new StandardMaterial('expMat', this.scene);
    mat.emissiveColor = new Color3(1, 0.4, 0.05);
    mat.alpha = 0.75;
    blast.material = mat;
    blast.isPickable = false;
    setTimeout(() => blast.dispose(), 280);

    for (const bot of [...this.enemies.bots]) {
      if (Vector3.Distance(bot.root.position, pos) <= radius) {
        const res = this.enemies.damageEnemy(`enemyBody_${bot.id}`, 150);
        if (res.eliminated && res.position) {
          this.combat.kills++;
          this.feedback.spawnDeathCrate(res.position);
          this.killFeed.pushKill('Sen', `Rakip #${bot.id}`, 'Patlayıcı', false);
        }
      }
    }
  }

  public throwPlayerGrenade(): void {
    const cam = this.cameraRig.getCamera();
    this.tactical.throwGrenade(cam.globalPosition, cam.getDirection(Vector3.Forward()));
  }

  public selectWeaponSlot(idx: number): void {
    this.combat.weaponIndex = idx;
    this.soldier.weapons3D.setActiveWeapon(idx);
    this.combat.ammoInMag = this.combat.getCurrentWeapon().magSize + this.attachments.getBonusMagSize();
  }

  private checkWallCollision(pos: Vector3): boolean {
    const r = 0.45;
    for (const b of this.world.buildingBounds) {
      if (
        pos.x + r > b.minimumWorld.x &&
        pos.x - r < b.maximumWorld.x &&
        pos.z + r > b.minimumWorld.z &&
        pos.z - r < b.maximumWorld.z &&
        pos.y < b.maximumWorld.y
      ) return true;
    }
    return false;
  }
  public update(dt: number): void {
    const state = this.input.poll();
    if (state.cameraTogglePressed) {
      const mode = this.cameraRig.togglePerspective();
      this.soldier.setPerspective(mode, this.cameraRig.getCamera());
      this.onPerspectiveChange?.(mode);
    }

    const inAnyVehicle = Boolean(this.combat.mountedVehicle || this.airSupport.activeChopper);
    if (this.dropSystem.phase === 'landed' && !inAnyVehicle) {
      this.soldier.root.setEnabled(!state.aimHeld);
    }

    this.cameraRig.update(
      state.lookDeltaX,
      state.lookDeltaY,
      dt,
      state.aimHeld,
      this.attachments.getScopeFov(),
      this.attachments.scope,
      this.leanDir
    );
    this.droneSonar.update(dt);
    this.pingClock.updateClock(this.combat.matchSeconds);
    this.dropSystem.updatePlane(dt, this.playerRoot);
    this.tactical.update(dt, this.playerRoot.position, (dmg) => {
      this.combat.health = Math.max(0, this.combat.health - dmg);
    });

    this.gadgets.checkDetonations(
      this.enemies.bots.map((b) => b.root.position),
      (pos) => this.triggerExplosionAt(pos, 8)
    );

    this.throwables.update(dt, (pos, radius, burnDmg) => {
      for (const bot of [...this.enemies.bots]) {
        if (Vector3.Distance(bot.root.position, pos) <= radius) {
          const res = this.enemies.damageEnemy(`enemyBody_${bot.id}`, burnDmg);
          if (res.eliminated && res.position) {
            this.combat.kills++;
            this.feedback.spawnDeathCrate(res.position);
            this.killFeed.pushKill('Sen', `Rakip #${bot.id}`, 'Molotof', false);
          }
        }
      }
    });

    const boost = this.consumables.update(dt, this.combat.health);
    this.combat.health = boost.newHp;

    let promptText = '';
    let speedNow = 0;
    const scaleY = this.stance === 'prone' ? 0.35 : this.stance === 'crouch' ? 0.65 : 1;

    if (this.dropSystem.phase === 'plane') {
      this.soldier.root.setEnabled(false);
      promptText = '[BOŞLUK] Uçaktan Paraşütle Atla';
      if (state.jumpPressed) {
        this.dropSystem.jumpFromPlane();
        this.soldier.root.setEnabled(true);
        this.voice.speak('Paraşütle atlayış başladı!');
      }
    } else if (this.dropSystem.phase === 'parachute') {
      promptText = 'Paraşütle Süzülüyorsun (WASD)';
      const yaw = this.cameraRig.getYaw();
      const dir = new Vector3(Math.sin(yaw), 0, Math.cos(yaw))
        .scale(state.moveZ)
        .add(new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).scale(state.moveX));
      if (dir.lengthSquared() > 0.001) {
        dir.normalize();
        this.soldier.root.rotation.y = Math.atan2(dir.x, dir.z);
        this.playerRoot.position.addInPlace(dir.scale(26 * dt));
      }
      this.playerRoot.position.y -= 16 * dt;
      const gY = Math.max(-0.4, this.world.getHeightAt(this.playerRoot.position.x, this.playerRoot.position.z));
      if (this.playerRoot.position.y <= gY) {
        this.playerRoot.position.y = gY;
        this.isGrounded = true;
        this.verticalVelocity = 0;
        this.dropSystem.onLanded();
        this.voice.speak('Bölgeye iniş yapıldı. Dikkatli ol!');
      }
    } else {
      const prayer = this.mosqueSys.update(dt, this.playerRoot.position, this.soldier.root);
      if (prayer.finished) {
        this.consumables.energy = 100;
        this.combat.health = Math.min(100, this.combat.health + 35);
        this.voice.speak('Allah kabul etsin! Moral ve enerji yenilendi.');
      }

      this.enemies.update(dt, this.playerRoot.position, (dmg) => {
        const res = this.ballistics.absorbIncomingDamage(dmg, this.combat.armor);
        this.combat.armor = res.newArmor;
        const nextHp = this.combat.health - res.hpDamage;
        if (nextHp <= 0 && this.reviveSys.tryTriggerKnockdown()) {
          this.combat.health = 15;
          this.stance = 'prone';
          this.voice.speak('Yere yıkıldın! Takım arkadaşına yaklaş!');
        } else {
          this.combat.health = Math.max(0, nextHp);
        }
      });

      const revState = this.reviveSys.update(dt, this.playerRoot.position, this.allySquad.allyRoot.position, state.interactPressed);
      if (revState.status === 'bled_out') this.combat.health = 0;
      else if (revState.status === 'revived') {
        this.combat.health = 50;
        this.stance = 'stand';
      } else if (revState.status === 'knocked') {
        promptText = revState.prompt;
      }

      const nearBot = this.enemies.bots.at(0) ?? null;
      this.allySquad.update(dt, this.playerRoot.position, true, nearBot ? nearBot.root.position : null, (dmg) => {
        if (!nearBot) return;
        const res = this.enemies.damageEnemy(`enemyBody_${nearBot.id}`, dmg);
        if (res.eliminated && res.position) {
          this.combat.kills++;
          this.feedback.spawnDeathCrate(res.position);
          this.killFeed.pushKill('Takım Arkadaşı', `Rakip #${nearBot.id}`, 'MPT-76', false);
        }
      });

      if (state.crouchPressed) this.stance = this.stance === 'crouch' ? 'stand' : 'crouch';
      if (state.pronePressed) this.stance = this.stance === 'prone' ? 'stand' : 'prone';
      this.cameraRig.setEyeHeight(GameConfig.PLAYER.eyeHeight * scaleY);

      if (!state.fireHeld) this.singleShotLock = false;
      const canFire =
        state.fireHeld &&
        !inAnyVehicle &&
        !prayer.praying &&
        (this.attachments.fireMode === 'OTOMATİK' || !this.singleShotLock);

      if (canFire) {
        this.singleShotLock = true;
        const recMult = this.attachments.getRecoilMultiplier();
        const cam = this.cameraRig.getCamera();
        const fired = this.combat.tryFire(
          cam,
          (p, y) => this.cameraRig.addRecoil(p * recMult, y * recMult),
          (hitName, dmg) => {
            if (this.doorsAndGlass.tryBreakGlass(hitName)) return;
            const barrelPos = this.landmarks.detonateBarrel(hitName);
            if (barrelPos) {
              this.triggerExplosionAt(barrelPos, 11);
              return;
            }
            const res = this.enemies.damageEnemy(hitName, dmg);
            if (res.hit && res.position && this.authority.validateHit(this.playerRoot.position, res.position, 450, dmg)) {
              const dist = Vector3.Distance(this.playerRoot.position, res.position);
              const scaledDmg = this.ballistics.calculateDistanceDamage(res.finalDamage, dist, this.combat.weaponIndex === 2);
              this.onHitmarker?.(scaledDmg, res.isHeadshot);
              this.feedback.spawnHitSpark(res.position);
              if (res.eliminated) {
                this.combat.kills++;
                this.feedback.spawnDeathCrate(res.position);
                this.killFeed.pushKill('Sen', 'Rakip Asker', this.combat.getCurrentWeapon().name, res.isHeadshot);
                this.voice.speak(res.isHeadshot ? 'Tam kafadan! Düşman indirildi!' : 'Düşman indirildi!');
              }
            } else {
              this.shellFx.spawnBulletHole(this.playerRoot.position.add(cam.getDirection(Vector3.Forward()).scale(18)));
            }
          }
        );
        if (fired) {
          this.soldier.triggerFireEffect();
          this.shellFx.ejectShell(cam.globalPosition, cam.getDirection(Vector3.Right()));
        }
      }
      if (state.reloadPressed) this.combat.reload();
      const glbLootPrompt = this.glbLootSys.getPrompt(this.playerRoot.position);
      const nearMosque = Vector3.Distance(this.playerRoot.position, new Vector3(-1825, this.playerRoot.position.y, -165)) < 26;
      const heli = this.airSupport.choppers.find((h) => Vector3.Distance(h.root.position, this.playerRoot.position) < 5.5);
      const veh = this.combat.vehicles.find((v) => Vector3.Distance(v.mesh.position, this.playerRoot.position) < 4.5);
      const lootIdx = this.world.lootDrops.findIndex((l) => Vector3.Distance(l.mesh.position, this.playerRoot.position) < 3);
      const crateIdx = this.feedback.deathCrates.findIndex((c) => Vector3.Distance(c.mesh.position, this.playerRoot.position) < 3.2);
      const dropPos = this.tactical.getAirdropPos();
      const nearAirdrop = dropPos && Vector3.Distance(dropPos, this.playerRoot.position) < 4.5;
      const nearDoor = this.doorsAndGlass.hasNearbyDoor(this.playerRoot.position);

      if (this.airSupport.activeChopper) {
        promptText = `[F] ${this.airSupport.activeChopper.name} İn (Boşluk: Yüksel)`;
        if (state.interactPressed) {
          this.playerRoot.position.copyFrom(this.airSupport.activeChopper.root.position).addInPlace(new Vector3(2.8, 0, 0));
          this.airSupport.activeChopper = null;
          this.soldier.root.setEnabled(true);
        }
      } else if (this.combat.mountedVehicle) {
        promptText = `[F] ${this.combat.mountedVehicle.name} İn`;
        if (state.interactPressed) {
          this.playerRoot.position.copyFrom(this.combat.mountedVehicle.mesh.position).addInPlace(new Vector3(2.2, 0, 0));
          this.combat.mountedVehicle = null;
          this.soldier.root.setEnabled(true);
        }
      } else if (glbLootPrompt) {
        promptText = glbLootPrompt;
        const picked = this.glbLootSys.collectNearby(this.playerRoot.position, state.interactPressed);
        if (picked && this.authority.validateLoot(this.playerRoot.position, picked.position)) {
          if (picked.type === 'heal') this.combat.health = Math.min(100, this.combat.health + picked.value);
          else if (picked.type === 'armor') this.combat.armor = Math.min(100, this.combat.armor + picked.value);
          else this.combat.reserveAmmo += picked.value;
        }
      } else if (nearMosque) {
        promptText = '[F] Sultanahmet Camii • Cemaatle Namaz Kıl (+100 Enerji)';
        if (state.interactPressed) this.mosqueSys.startPrayer();
      } else if (nearAirdrop) {
        promptText = '[F] Yardım Sandığını Aç (JNG-90 Bora + Zırh)';
        if (state.interactPressed && this.tactical.collectAirdrop()) {
          this.selectWeaponSlot(2);
          this.combat.armor = 100;
          this.combat.health = 100;
          this.combat.reserveAmmo += 60;
        }
      } else if (nearDoor) {
        promptText = '[F] Kapıyı Aç / Kapat';
        if (state.interactPressed) this.doorsAndGlass.tryToggleNearbyDoor(this.playerRoot.position);
      } else if (crateIdx >= 0) {
        promptText = '[F] Rakip Ganimet Sandığını Al';
        if (state.interactPressed || SettingsStore.data.autoLoot) {
          const c = this.feedback.collectCrate(crateIdx);
          if (c) {
            this.combat.health = Math.min(100, this.combat.health + c.heal);
            this.combat.reserveAmmo += c.ammo;
          }
        }
      } else if (heli) {
        promptText = `[F] ${heli.name} Uçur`;
        if (state.interactPressed) {
          this.airSupport.activeChopper = heli;
          this.soldier.root.setEnabled(false);
        }
      } else if (veh) {
        promptText = `[F] ${veh.name} Bin`;
        if (state.interactPressed) {
          this.combat.mountedVehicle = veh;
          this.soldier.root.setEnabled(false);
        }
      } else if (lootIdx >= 0) {
        const item = this.world.lootDrops[lootIdx];
        promptText = `[F] Al: ${item.label}`;
        if (state.interactPressed || SettingsStore.data.autoLoot) {
          if (item.type === 'armor') this.combat.armor = Math.min(100, this.combat.armor + item.amount);
          else this.combat.health = Math.min(100, this.combat.health + item.amount);
          this.combat.reserveAmmo += 30;
          item.mesh.dispose();
          this.world.lootDrops.splice(lootIdx, 1);
        }
      }

      if (this.airSupport.activeChopper) {
        this.combat.updateMatchAndVehicles(dt, this.playerRoot.position, 0, 0);
        this.airSupport.update(dt, state.moveZ, state.moveX, state.jumpPressed, state.sprint);
        this.playerRoot.position.copyFrom(this.airSupport.activeChopper.root.position);
      } else if (this.combat.mountedVehicle) {
        this.combat.updateMatchAndVehicles(dt, this.playerRoot.position, state.moveZ, state.moveX);
        this.playerRoot.position.copyFrom(this.combat.mountedVehicle.mesh.position);
      } else {
        this.combat.updateMatchAndVehicles(dt, this.playerRoot.position, 0, 0);
        const yaw = this.cameraRig.getYaw();
        const dir = new Vector3(Math.sin(yaw), 0, Math.cos(yaw))
          .scale(state.moveZ)
          .add(new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).scale(state.moveX));
        if (dir.lengthSquared() > 0.001) {
          dir.normalize();
          this.soldier.root.rotation.y = Math.atan2(dir.x, dir.z);
          const mult = (this.stance === 'prone' ? 0.35 : this.stance === 'crouch' ? 0.6 : 1) * boost.speedBonus;
          speedNow =
            (state.sprint && this.stance === 'stand' ? GameConfig.PLAYER.sprintSpeed : GameConfig.PLAYER.walkSpeed) * mult;
          const next = this.playerRoot.position.add(dir.scale(speedNow * dt));
          if (!this.checkWallCollision(next)) {
            this.playerRoot.position.x = next.x;
            this.playerRoot.position.z = next.z;
          }
        }
        const gY = Math.max(-0.4, this.world.getHeightAt(this.playerRoot.position.x, this.playerRoot.position.z));
        if (this.playerRoot.position.y <= gY + 0.08 && this.verticalVelocity <= 0) this.isGrounded = true;
        if (state.jumpPressed && this.isGrounded) {
          this.stance = 'stand';
          this.verticalVelocity = 8.4;
          this.isGrounded = false;
        }
        this.verticalVelocity -= 21.0 * dt;
        this.playerRoot.position.y += this.verticalVelocity * dt;
        if (this.playerRoot.position.y <= gY && this.verticalVelocity <= 0) {
          this.playerRoot.position.y = gY;
          this.verticalVelocity = 0;
          this.isGrounded = true;
        }
      }
    }

    this.unrealGI.update(dt);
    this.traffic.update(dt);
    this.livingWorld.update(dt);
    this.realTraffic.update(dt);
    this.shellFx.updateFootDust(dt, this.playerRoot.position, speedNow);
    this.soldier.update(dt, speedNow, scaleY, state.aimHeld);
    this.world.updateChunks(this.playerRoot.position, this.perf.viewRadius);
    const reg = this.world.getNearestRegion(this.playerRoot.position);
    const w = this.combat.getCurrentWeapon();

    this.onHudUpdate?.({
      regionLabel: `${reg.city} • ${reg.district} | Leş: ${this.combat.kills}`,
      health: Math.round(this.combat.health),
      armor: Math.round(this.combat.armor),
      energy: Math.round(this.consumables.energy),
      weaponName: `${w.name} [${this.attachments.scope} • ${this.attachments.fireMode}]`,
      ammoText: this.combat.isReloading ? 'Dolduruluyor...' : `${this.combat.ammoInMag} / ${this.combat.reserveAmmo}`,
      alive: this.enemies.bots.length + 1,
      kills: this.combat.kills,
      zoneRadius: Math.round(this.combat.zoneRadius),
      vehicleLabel: this.airSupport.activeChopper
        ? `${this.airSupport.activeChopper.name} (İrtifa: ${Math.round(this.playerRoot.position.y)}m)`
        : this.combat.mountedVehicle
          ? `${this.combat.mountedVehicle.name} (%${Math.round(this.combat.mountedVehicle.fuel)})`
          : '',
      promptText,
      playerX: this.playerRoot.position.x,
      playerZ: this.playerRoot.position.z,
      playerYaw: this.cameraRig.getYaw(),
      dropPhase: this.dropSystem.phase,
      isAiming: state.aimHeld,
      survivalSec: this.combat.matchSeconds
    });
  }

  public getScene(): Scene { return this.scene; }
  public dispose(): void { this.scene.dispose(); }
}
