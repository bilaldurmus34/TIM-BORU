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

export class BaseScene {
  private readonly scene: Scene;
  private readonly playerRoot: TransformNode;
  private readonly playerVisual: Mesh;
  private readonly cameraRig: CameraRig;
  private readonly input: InputManager;

  private verticalVelocity = 0;
  private isGrounded = true;
  private onPerspectiveChange?: (mode: 'FPS' | 'TPS') => void;

  constructor(
    engine: Engine | WebGPUEngine,
    input: InputManager,
    onPerspectiveChange?: (mode: 'FPS' | 'TPS') => void
  ) {
    this.input = input;
    this.onPerspectiveChange = onPerspectiveChange;
    this.scene = new Scene(engine);
    this.scene.clearColor = new Color4(0.53, 0.72, 0.88, 1.0);
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = 0.0012;
    this.scene.fogColor = new Color3(0.65, 0.78, 0.88);

    this.setupLighting();
    this.setupTestTerrain();

    // Oyuncu kök düğümü (Sonraki aşamada tam iskeletli karakterle değiştirilecek)
    this.playerRoot = new TransformNode('playerRoot', this.scene);
    this.playerRoot.position = new Vector3(0, 0, 0);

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
  }

  private setupLighting(): void {
    const hemiLight = new HemisphericLight('hemiLight', new Vector3(0, 1, 0), this.scene);
    hemiLight.intensity = 0.65;
    hemiLight.groundColor = new Color3(0.25, 0.24, 0.22);

    const sunLight = new DirectionalLight('sunLight', new Vector3(-0.5, -1, 0.4), this.scene);
    sunLight.intensity = 1.25;
  }

  private setupTestTerrain(): void {
    // Temel eğitim / test alanı zemini (2. aşamada gerçek coğrafi chunk sistemi bağlanacak)
    const ground = MeshBuilder.CreateGround(
      'trainingGround',
      { width: 400, height: 400, subdivisions: 32 },
      this.scene
    );
    const groundMat = new StandardMaterial('groundMat', this.scene);
    groundMat.diffuseColor = new Color3(0.28, 0.34, 0.25);
    groundMat.specularColor = new Color3(0.05, 0.05, 0.05);
    ground.material = groundMat;

    // Mesafe ve yön referansı için test blokları
    const refMat = new StandardMaterial('refMat', this.scene);
    refMat.diffuseColor = new Color3(0.45, 0.46, 0.48);

    for (let i = 1; i <= 8; i++) {
      const box = MeshBuilder.CreateBox(
        `refBlock_${i}`,
        { width: 4, height: 2 + (i % 3) * 1.5, depth: 4 },
        this.scene
      );
      const angle = (i / 8) * Math.PI * 2;
      box.position = new Vector3(Math.cos(angle) * 28, (2 + (i % 3) * 1.5) / 2, Math.sin(angle) * 28);
      box.material = refMat;
    }
  }

  public update(dt: number): void {
    const state = this.input.poll();

    if (state.cameraTogglePressed) {
      const mode = this.cameraRig.togglePerspective();
      // FPS modunda karakter gövdesinin kamerayı kapatmasını önle
      this.playerVisual.isVisible = mode === 'TPS';
      this.onPerspectiveChange?.(mode);
    }

    this.cameraRig.update(state.lookDeltaX, state.lookDeltaY, dt);

    // Yatay hareket yönünü kamera açısına göre hesapla
    const yaw = this.cameraRig.getYaw();
    const forward = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

    const moveDir = forward.scale(state.moveZ).add(right.scale(state.moveX));
    if (moveDir.lengthSquared() > 0.001) {
      moveDir.normalize();
      this.playerVisual.rotation.y = Math.atan2(moveDir.x, moveDir.z);
    }

    const speed = state.sprint ? GameConfig.PLAYER.sprintSpeed : GameConfig.PLAYER.walkSpeed;
    this.playerRoot.position.addInPlace(moveDir.scale(speed * dt));

    // Zıplama ve yerçekimi
    if (state.jumpPressed && this.isGrounded) {
      this.verticalVelocity = GameConfig.PLAYER.jumpForce;
      this.isGrounded = false;
    }

    this.verticalVelocity += GameConfig.PLAYER.gravity * dt;
    this.playerRoot.position.y += this.verticalVelocity * dt;

    if (this.playerRoot.position.y <= 0) {
      this.playerRoot.position.y = 0;
      this.verticalVelocity = 0;
      this.isGrounded = true;
    }
  }

  public getScene(): Scene {
    return this.scene;
  }

  public dispose(): void {
    this.scene.dispose();
  }
}
