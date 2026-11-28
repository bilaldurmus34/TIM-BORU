import {
  Color3,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
  TransformNode,
  Vector3
} from '@babylonjs/core';

export type DropPhase = 'plane' | 'parachute' | 'landed';

export class DropSystem {
  public phase: DropPhase = 'plane';
  private readonly planeMesh: Mesh;
  private readonly chuteRoot: TransformNode;
  private planeProgress = 0;

  constructor(private readonly scene: Scene, playerRoot: TransformNode) {
    // Nakliye Uçağı Modeli
    this.planeMesh = MeshBuilder.CreateBox('transportPlane', { width: 6, height: 3.5, depth: 22 }, scene);
    const wings = MeshBuilder.CreateBox('planeWings', { width: 28, height: 0.5, depth: 4 }, scene);
    wings.parent = this.planeMesh;

    const planeMat = new StandardMaterial('planeMat', scene);
    planeMat.diffuseColor = new Color3(0.22, 0.26, 0.24);
    this.planeMesh.material = planeMat;
    wings.material = planeMat;
    this.planeMesh.isPickable = false;
    wings.isPickable = false;

    // Paraşüt Kubbesi
    this.chuteRoot = new TransformNode('parachuteRoot', scene);
    this.chuteRoot.parent = playerRoot;
    this.chuteRoot.position.y = 2.6;

    const canopy = MeshBuilder.CreateSphere('chuteCanopy', { diameter: 4.5, slice: 0.5 }, scene);
    canopy.parent = this.chuteRoot;
    const chuteMat = new StandardMaterial('chuteMat', scene);
    chuteMat.diffuseColor = new Color3(0.85, 0.32, 0.18);
    canopy.material = chuteMat;
    canopy.isPickable = false;

    this.chuteRoot.setEnabled(false);
    this.planeMesh.position.set(-1850, 260, -150);
  }

  public jumpFromPlane(): void {
    if (this.phase !== 'plane') return;
    this.phase = 'parachute';
    this.chuteRoot.setEnabled(true);
  }

  public updatePlane(dt: number, playerRoot: TransformNode): void {
    // İstanbul (-1850) -> Akçakoca (+1500) rotası
    this.planeProgress = Math.min(1, this.planeProgress + dt * 0.018);
    const px = -1850 + this.planeProgress * 3350;
    const pz = -150 + Math.sin(this.planeProgress * Math.PI) * 180;
    this.planeMesh.position.set(px, 260, pz);
    this.planeMesh.rotation.y = Math.PI / 2;

    if (this.phase === 'plane') {
      playerRoot.position.set(px, 256, pz);
      if (this.planeProgress >= 0.98) this.jumpFromPlane();
    }
  }

  public onLanded(): void {
    if (this.phase === 'landed') return;
    this.phase = 'landed';
    this.chuteRoot.setEnabled(false);
  }
}
