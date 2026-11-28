import {
  Color3,
  Color4,
  DirectionalLight,
  Engine,
  HemisphericLight,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
  TransformNode,
  Vector3,
  WebGPUEngine
} from '@babylonjs/core';
import { GameConfig } from '../core/GameConfig';
import { PerformanceManager } from '../core/PerformanceManager';
import { CameraRig } from '../systems/CameraRig';
import { CombatAndVehicles } from '../systems/CombatAndVehicles';
import { InputManager } from '../systems/InputManager';
import { MarmaraWorld } from '../world/MarmaraWorld';

export interface HudTelemetry {
  regionLabel: string;
  health: number;
  armor: number;
  weaponName: string;
  ammoText: string;
  alive: number;
  zoneRadius: number;
  vehicleLabel: string;
  promptText: string;
}

export class BaseScene {
  private readonly scene: Scene;
  private readonly world: MarmaraWorld;
  private readonly combat: CombatAndVehicles;
  private readonly perf: PerformanceManager;
  private readonly playerRoot: TransformNode;
  private readonly playerVisual: Mesh;
  private readonly cameraRig: CameraRig;
  private readonly input: InputManager;

  private stance: 'stand' | 'crouch' | 'prone' = 'stand';
  private verticalVelocity = 0;
  private isGrounded = true;
  private onPerspectiveChange?: (mode: 'FPS' | 'TPS') => void;
  private onHudUpdate?: (data: HudTelemetry) => void;

  constructor(
    engine: Engine | WebGPUEngine,
    input: InputManager,
    isMobile: boolean,
    onPerspectiveChange?: (mode: 'FPS' | 'TPS') => void,
    onHudUpdate?: (data: HudTelemetry) => void
  ) {
    this.input = input;
    this.onPerspectiveChange = onPerspectiveChange;
    this.onHudUpdate = onHudUpdate;

    this.scene = new Scene(engine);
    this.scene.clearColor = new Color4(0.53, 0.72, 0.88, 1.0);
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogColor = new Color3(0.65, 0.78, 0.88);

    this.perf = new PerformanceManager(engine, this.scene, isMobile);
    this.setupLighting();

    this.world = new MarmaraWorld(this.scene);
    this.combat = new CombatAndVehicles(this.scene, this.world);

    // Başlangıç: İstanbul - Kadıköy
    this.playerRoot = new TransformNode('playerRoot', this.scene);
    const startY = this.world.getHeightAt(-1600, -180);
    this.playerRoot.position = new Vector3(-1600, startY, -180);

    this.playerVisual = MeshBuilder.CreateCapsule('playerBody', { height: 1.8, radius: 0.35 }, this.scene);
    this.playerVisual.parent = this.playerRoot;
    this.playerVisual.position.y = 0.9;
    this.playerVisual.isPickable = false;

    const playerMat = new StandardMaterial('playerMat', this.scene);
    playerMat.diffuseColor = new Color3(0.22, 0.28, 0.24);
    this.playerVisual.material = playerMat;

    this.cameraRig = new CameraRig(this.scene, this.playerRoot);
    this.world.updateChunks(this.playerRoot.position, this.perf.viewRadius);
  }

  private setupLighting(): void {
    const hemi = new HemisphericLight('hemiLight', new Vector3(0, 1, 0), this.scene);
    hemi.intensity = 0.65;
    const sun = new DirectionalLight('sunLight', new Vector3(-0.5, -1, 0.4), this.scene);
    sun.intensity = 1.25;
  }

  private checkWallCollision(nextPos: Vector3): boolean {
    const r = 0.45;
    for (const box of this.world.buildingBounds) {
      if (
        nextPos.x + r > box.minimumWorld.x &&
        nextPos.x - r < box.maximumWorld.x &&
        nextPos.z + r > box.minimumWorld.z &&
        nextPos.z - r < box.maximumWorld.z &&
        nextPos.y < box.maximumWorld.y
      ) return true;
    }
    return false;
  }

  public update(dt: number): void {
    const state = this.input.poll();

    if (state.cameraTogglePressed) {
      const mode = this.cameraRig.togglePerspective();
      this.playerVisual.isVisible = mode === 'TPS';
      this.onPerspectiveChange?.(mode);
    }

    // Duruş değişimi (Eğilme / Yatma)
    if (state.crouchPressed) this.stance = this.stance === 'crouch' ? 'stand' : 'crouch';
    if (state.pronePressed) this.stance = this.stance === 'prone' ? 'stand' : 'prone';
    const scaleY = this.stance === 'prone' ? 0.35 : this.stance === 'crouch' ? 0.65 : 1.0;
    this.playerVisual.scaling.y = scaleY;
    this.cameraRig.setEyeHeight(GameConfig.PLAYER.eyeHeight * scaleY);

    // Silah ateş ve şarjör
    if (state.fireHeld && !this.combat.mountedVehicle) {
      this.combat.tryFire(this.cameraRig.getCamera(), (p, y) => this.cameraRig.addRecoil(p, y));
    }
    if (state.reloadPressed) this.combat.reload();

    this.cameraRig.update(state.lookDeltaX, state.lookDeltaY, dt, state.aimHeld);

    // Etkileşim (F tuşu: Araca bin/in veya ganimet al)
    let promptText = '';
    const nearVeh = this.combat.vehicles.find(
      (v) => Vector3.Distance(v.mesh.position, this.playerRoot.position) < 4.5
    );
    const nearLootIdx = this.world.lootDrops.findIndex(
      (l) => Vector3.Distance(l.mesh.position, this.playerRoot.position) < 3.0
    );

    if (this.combat.mountedVehicle) {
      promptText = `[F] ${this.combat.mountedVehicle.name} Araçtan İn`;
      if (state.interactPressed) {
        this.playerRoot.position.copyFrom(this.combat.mountedVehicle.mesh.position).addInPlace(new Vector3(2.2, 0, 0));
        this.combat.mountedVehicle = null;
        this.playerVisual.isVisible = this.cameraRig.getPerspective() === 'TPS';
      }
    } else if (nearVeh) {
      promptText = `[F] ${nearVeh.name} Bin`;
      if (state.interactPressed) {
        this.combat.mountedVehicle = nearVeh;
        this.playerVisual.isVisible = false;
      }
    } else if (nearLootIdx >= 0) {
      const item = this.world.lootDrops[nearLootIdx];
      promptText = `[F] Al: ${item.label}`;
      if (state.interactPressed) {
        if (item.type === 'armor') this.combat.armor = Math.min(100, this.combat.armor + item.amount);
        else this.combat.health = Math.min(100, this.combat.health + item.amount);
        this.combat.reserveAmmo += 30;
        item.mesh.dispose();
        this.world.lootDrops.splice(nearLootIdx, 1);
      }
    }

    // Araç veya Yaya Hareketi
    if (this.combat.mountedVehicle) {
      this.combat.updateMatchAndVehicles(dt, this.playerRoot.position, state.moveZ, state.moveX);
      this.playerRoot.position.copyFrom(this.combat.mountedVehicle.mesh.position);
    } else {
      this.combat.updateMatchAndVehicles(dt, this.playerRoot.position, 0, 0);
      const yaw = this.cameraRig.getYaw();
      const forward = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      const moveDir = forward.scale(state.moveZ).add(right.scale(state.moveX));

      if (moveDir.lengthSquared() > 0.001) {
        moveDir.normalize();
        this.playerVisual.rotation.y = Math.atan2(moveDir.x, moveDir.z);
      }

      const mult = this.stance === 'prone' ? 0.35 : this.stance === 'crouch' ? 0.6 : 1.0;
      const speed = (state.sprint && this.stance === 'stand' ? GameConfig.PLAYER.sprintSpeed : GameConfig.PLAYER.walkSpeed) * mult;
      const candidate = this.playerRoot.position.add(moveDir.scale(speed * dt));

      if (!this.checkWallCollision(candidate)) {
        this.playerRoot.position.x = candidate.x;
        this.playerRoot.position.z = candidate.z;
      }

      if (state.jumpPressed && this.isGrounded && this.stance === 'stand') {
        this.verticalVelocity = GameConfig.PLAYER.jumpForce;
        this.isGrounded = false;
      }

      this.verticalVelocity += GameConfig.PLAYER.gravity * dt;
      this.playerRoot.position.y += this.verticalVelocity * dt;
      const groundY = Math.max(-0.4, this.world.getHeightAt(this.playerRoot.position.x, this.playerRoot.position.z));

      if (this.playerRoot.position.y <= groundY) {
        this.playerRoot.position.y = groundY;
        this.verticalVelocity = 0;
        this.isGrounded = true;
      }
    }

    this.world.updateChunks(this.playerRoot.position, this.perf.viewRadius);
    const region = this.world.getNearestRegion(this.playerRoot.position);
    const w = this.combat.getCurrentWeapon();

    this.onHudUpdate?.({
      regionLabel: `${region.city} • ${region.district}`,
      health: Math.round(this.combat.health),
      armor: Math.round(this.combat.armor),
      weaponName: w.name,
      ammoText: this.combat.isReloading ? 'Dolduruluyor...' : `${this.combat.ammoInMag} / ${this.combat.reserveAmmo}`,
      alive: this.combat.alivePlayers,
      zoneRadius: Math.round(this.combat.zoneRadius),
      vehicleLabel: this.combat.mountedVehicle ? `${this.combat.mountedVehicle.name} (Yakıt: %${Math.round(this.combat.mountedVehicle.fuel)})` : '',
      promptText
    });
  }

  public getScene(): Scene { return this.scene; }
  public dispose(): void { this.scene.dispose(); }
}
