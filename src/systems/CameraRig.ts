import { Ray, Scene, TransformNode, UniversalCamera, Vector3 } from '@babylonjs/core';
import { CameraPerspective, GameConfig } from '../core/GameConfig';

export class CameraRig {
  private readonly camera: UniversalCamera;
  private readonly yawNode: TransformNode;
  private readonly pitchNode: TransformNode;
  private readonly scene: Scene;
  private perspective: CameraPerspective = 'TPS';

  private yaw = 0;
  private pitch = 0.12;
  private currentDistance = 3.8;
  private targetDistance = 3.8;

  private readonly tpsDistance = 3.8;
  private readonly tpsShoulderOffset = 0.55;
  private readonly sensitivity = 0.0024;

  constructor(scene: Scene, anchor: TransformNode) {
    this.scene = scene;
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
  }

  public getCamera(): UniversalCamera {
    return this.camera;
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

  public addRecoil(pitchKick: number, yawKick: number): void {
    this.pitch -= pitchKick;
    this.yaw += yawKick;
  }

  public setEyeHeight(height: number): void {
    this.yawNode.position.y = height;
  }

  public update(lookDeltaX: number, lookDeltaY: number, dt: number, isAiming = false): void {
    this.yaw += lookDeltaX * this.sensitivity;
    this.pitch += lookDeltaY * this.sensitivity;

    const maxPitch = Math.PI * 0.44;
    this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));

    this.yawNode.rotation.y = this.yaw;
    this.pitchNode.rotation.x = this.pitch;

    // Nişan alma (ADS) FOV geçişi
    const targetFov = isAiming ? 0.62 : 1.05;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 12);

    // Duvar çarpışma koruması (TPS modunda kamera duvarın içine girmez)
    let safeDist = this.targetDistance;
    if (this.perspective === 'TPS') {
      const origin = this.yawNode.getAbsolutePosition();
      const backDir = this.camera.getDirection(Vector3.Backward());
      const ray = new Ray(origin, backDir, this.tpsDistance);
      const hit = this.scene.pickWithRay(ray, (m) => m.isPickable && m.name.startsWith('bld_'));
      if (hit?.hit && hit.distance < safeDist) {
        safeDist = Math.max(0.6, hit.distance - 0.3);
      }
    }

    const lerpSpeed = Math.min(1, dt * 14);
    this.currentDistance += (safeDist - this.currentDistance) * lerpSpeed;

    const ratio = this.currentDistance / this.tpsDistance;
    this.camera.position.set(this.tpsShoulderOffset * ratio, 0, -this.currentDistance);
  }
}
