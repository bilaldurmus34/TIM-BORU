import { Scene, TransformNode, UniversalCamera, Vector3 } from '@babylonjs/core';
import { CameraPerspective, GameConfig } from '../core/GameConfig';

export class CameraRig {
  private readonly camera: UniversalCamera;
  private readonly yawNode: TransformNode;
  private readonly pitchNode: TransformNode;
  private perspective: CameraPerspective = 'TPS';

  private yaw = 0;
  private pitch = 0.15;
  private currentDistance = 3.8;
  private targetDistance = 3.8;

  private readonly tpsDistance = 3.8;
  private readonly tpsShoulderOffset = 0.55;
  private readonly sensitivity = 0.0024;

  constructor(scene: Scene, anchor: TransformNode) {
    this.yawNode = new TransformNode('cameraYawNode', scene);
    this.yawNode.parent = anchor;
    this.yawNode.position = new Vector3(0, GameConfig.PLAYER.eyeHeight, 0);

    this.pitchNode = new TransformNode('cameraPitchNode', scene);
    this.pitchNode.parent = this.yawNode;

    this.camera = new UniversalCamera('playerCamera', Vector3.Zero(), scene);
    this.camera.parent = this.pitchNode;
    this.camera.minZ = 0.1;
    this.camera.maxZ = 3500;
    this.camera.fov = 1.05;
    this.camera.inputs.clear();

    scene.activeCamera = this.camera;
    this.applyPerspectiveImmediate();
  }

  public togglePerspective(): CameraPerspective {
    this.perspective = this.perspective === 'TPS' ? 'FPS' : 'TPS';
    this.targetDistance = this.perspective === 'TPS' ? this.tpsDistance : 0;
    return this.perspective;
  }

  public getPerspective(): CameraPerspective {
    return this.perspective;
  }

  public getYaw(): number {
    return this.yaw;
  }

  private applyPerspectiveImmediate(): void {
    this.currentDistance = this.targetDistance;
    this.updateCameraOffset();
  }

  private updateCameraOffset(): void {
    const ratio = this.currentDistance / this.tpsDistance;
    const xOffset = this.tpsShoulderOffset * ratio;
    const zOffset = -this.currentDistance;
    this.camera.position.set(xOffset, 0, zOffset);
  }

  public update(lookDeltaX: number, lookDeltaY: number, dt: number): void {
    this.yaw += lookDeltaX * this.sensitivity;
    this.pitch += lookDeltaY * this.sensitivity;

    // Bakış açısı dikey sınırları (-80° ile +80°)
    const maxPitch = Math.PI * 0.44;
    this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));

    this.yawNode.rotation.y = this.yaw;
    this.pitchNode.rotation.x = this.pitch;

    // FPS <-> TPS yumuşak geçiş
    const lerpSpeed = Math.min(1, dt * 14);
    this.currentDistance += (this.targetDistance - this.currentDistance) * lerpSpeed;
    this.updateCameraOffset();
  }
}
