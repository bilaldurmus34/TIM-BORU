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
import { CameraRig } from '../systems/CameraRig';
import { InputManager } from '../systems/InputManager';
import { MarmaraWorld } from '../world/MarmaraWorld';

export class BaseScene {
  private readonly scene: Scene;
  private readonly world: MarmaraWorld;
  private readonly playerRoot: TransformNode;
  private readonly playerVisual: Mesh;
  private readonly cameraRig: CameraRig;
  private readonly input: InputManager;

  private verticalVelocity = 0;
  private isGrounded = true;
  private onPerspectiveChange?: (mode: 'FPS' | 'TPS') => void;
  private onRegionChange?: (label: string) => void;

  constructor(
    engine: Engine | WebGPUEngine,
    input: InputManager,
    onPerspectiveChange?: (mode: 'FPS' | 'TPS') => void,
    onRegionChange?: (label: string) => void
  ) {
    this.input = input;
    this.onPerspectiveChange = onPerspectiveChange;
    this.onRegionChange = onRegionChange;

    this.scene = new Scene(engine);
    this.scene.clearColor = new Color4(0.53, 0.72, 0.88, 1.0);
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = 0.0009;
    this.scene.fogColor = new Color3(0.65, 0.78, 0.88);

    this.setupLighting();
    this.world = new MarmaraWorld(this.scene);

    // Başlangıç noktası: İstanbul - Kadıköy
    this.playerRoot = new TransformNode('playerRoot', this.scene);
    const startY = this.world.getHeightAt(-1600, -180);
    this.playerRoot.position = new Vector3(-1600, startY, -180);

    this.playerVisual = MeshBuilder.CreateCapsule(
      'playerPlaceholder',
      { height: 1.8, radius: 0.35 },
      this.scene
    );
    this.playerVisual.parent = this.playerRoot;
    this.playerVisual.position.y = 0.9;

    const playerMat = new StandardMaterial('playerMat', this.scene);
    playerMat.diffuseColor = new Color3(0.22, 0.28, 0.24);
    this.playerVisual.material = playerMat;

    this.cameraRig = new CameraRig(this.scene, this.playerRoot);
    this.world.updateChunks(this.playerRoot.position);
  }

  private setupLighting(): void {
    const hemiLight = new HemisphericLight('hemiLight', new Vector3(0, 1, 0), this.scene);
    hemiLight.intensity = 0.65;
    hemiLight.groundColor = new Color3(0.25, 0.24, 0.22);

    const sunLight = new DirectionalLight('sunLight', new Vector3(-0.5, -1, 0.4), this.scene);
    sunLight.intensity = 1.25;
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
      ) {
        return true;
      }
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

    this.cameraRig.update(state.lookDeltaX, state.lookDeltaY, dt);

    const yaw = this.cameraRig.getYaw();
    const forward = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

    const moveDir = forward.scale(state.moveZ).add(right.scale(state.moveX));
    if (moveDir.lengthSquared() > 0.001) {
      moveDir.normalize();
      this.playerVisual.rotation.y = Math.atan2(moveDir.x, moveDir.z);
    }

    const speed = state.sprint ? GameConfig.PLAYER.sprintSpeed : GameConfig.PLAYER.walkSpeed;
    const step = moveDir.scale(speed * dt);
    const candidatePos = this.playerRoot.position.add(step);

    if (!this.checkWallCollision(candidatePos)) {
      this.playerRoot.position.x = candidatePos.x;
      this.playerRoot.position.z = candidatePos.z;
    }

    if (state.jumpPressed && this.isGrounded) {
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

    this.world.updateChunks(this.playerRoot.position);
    const region = this.world.getNearestRegion(this.playerRoot.position);
    this.onRegionChange?.(`${region.city} - ${region.district}`);
  }

  public getScene(): Scene {
    return this.scene;
  }

  public dispose(): void {
    this.scene.dispose();
  }
}
