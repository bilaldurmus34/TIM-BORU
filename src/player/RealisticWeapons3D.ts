import { Color3, MeshBuilder, PBRMaterial, Scene, StandardMaterial, TransformNode } from '@babylonjs/core';

export class RealisticWeapons3D {
  public readonly root: TransformNode;
  private readonly models: TransformNode[] = [];

  constructor(private readonly scene: Scene) {
    this.root = new TransformNode('detailedWeaponHolder', scene);

    const gunSteel = new PBRMaterial('wSteelPBR', scene);
    gunSteel.albedoColor = new Color3(0.09, 0.1, 0.11);
    gunSteel.metallic = 0.92;
    gunSteel.roughness = 0.25;

    const polymerTan = new PBRMaterial('wTanPBR', scene);
    polymerTan.albedoColor = new Color3(0.48, 0.42, 0.31);
    polymerTan.roughness = 0.65;

    const lensMat = new StandardMaterial('scopeLensMat', scene);
    lensMat.emissiveColor = new Color3(0.15, 0.65, 0.9);

    this.models.push(this.buildMpt76(gunSteel, polymerTan, lensMat));
    this.models.push(this.buildMp5(gunSteel, lensMat));
    this.models.push(this.buildBora12(gunSteel, polymerTan, lensMat));

    this.setActiveWeapon(0);
  }

  private buildMpt76(steel: PBRMaterial, tan: PBRMaterial, lens: StandardMaterial): TransformNode {
    const g = new TransformNode('model_mpt76', this.scene);
    g.parent = this.root;

    const receiver = MeshBuilder.CreateBox('mptRec', { width: 0.048, height: 0.085, depth: 0.34 }, this.scene);
    receiver.parent = g;
    receiver.material = steel;

    const handguard = MeshBuilder.CreateBox('mptHand', { width: 0.052, height: 0.068, depth: 0.28 }, this.scene);
    handguard.parent = g;
    handguard.position.set(0, 0.005, 0.31);
    handguard.material = tan;

    const stock = MeshBuilder.CreateBox('mptStock', { width: 0.042, height: 0.11, depth: 0.24 }, this.scene);
    stock.parent = g;
    stock.position.set(0, -0.015, -0.28);
    stock.material = tan;

    const mag = MeshBuilder.CreateBox('mptMag', { width: 0.036, height: 0.18, depth: 0.075 }, this.scene);
    mag.parent = g;
    mag.position.set(0, -0.11, 0.06);
    mag.rotation.x = 0.18;
    mag.material = steel;

    const barrel = MeshBuilder.CreateCylinder('mptBar', { diameter: 0.018, height: 0.24 }, this.scene);
    barrel.rotation.x = Math.PI / 2;
    barrel.parent = g;
    barrel.position.set(0, 0.012, 0.56);
    barrel.material = steel;

    const scope = MeshBuilder.CreateCylinder('mptScope', { diameter: 0.038, height: 0.14 }, this.scene);
    scope.rotation.x = Math.PI / 2;
    scope.parent = g;
    scope.position.set(0, 0.068, 0.02);
    scope.material = steel;

    const optic = MeshBuilder.CreateSphere('mptOptic', { diameter: 0.032 }, this.scene);
    optic.parent = scope;
    optic.position.y = -0.068;
    optic.material = lens;

    g.getChildMeshes().forEach((m) => (m.isPickable = false));
    return g;
  }

  private buildMp5(steel: PBRMaterial, lens: StandardMaterial): TransformNode {
    const g = new TransformNode('model_mp5', this.scene);
    g.parent = this.root;

    const body = MeshBuilder.CreateBox('mp5Body', { width: 0.044, height: 0.08, depth: 0.36 }, this.scene);
    body.parent = g;
    body.material = steel;

    const suppressor = MeshBuilder.CreateCylinder('mp5Supp', { diameter: 0.036, height: 0.22 }, this.scene);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.parent = g;
    suppressor.position.set(0, 0.008, 0.28);
    suppressor.material = steel;

    const mag = MeshBuilder.CreateBox('mp5Mag', { width: 0.028, height: 0.2, depth: 0.045 }, this.scene);
    mag.parent = g;
    mag.position.set(0, -0.12, 0.08);
    mag.rotation.x = 0.24;
    mag.material = steel;

    const redDot = MeshBuilder.CreateBox('mp5Dot', { width: 0.034, height: 0.034, depth: 0.065 }, this.scene);
    redDot.parent = g;
    redDot.position.set(0, 0.06, 0.0);
    redDot.material = lens;

    g.getChildMeshes().forEach((m) => (m.isPickable = false));
    return g;
  }

  private buildBora12(steel: PBRMaterial, tan: PBRMaterial, lens: StandardMaterial): TransformNode {
    const g = new TransformNode('model_bora12', this.scene);
    g.parent = this.root;

    const chassis = MeshBuilder.CreateBox('boraChas', { width: 0.052, height: 0.09, depth: 0.54 }, this.scene);
    chassis.parent = g;
    chassis.material = tan;

    const longBarrel = MeshBuilder.CreateCylinder('boraBar', { diameter: 0.024, height: 0.56 }, this.scene);
    longBarrel.rotation.x = Math.PI / 2;
    longBarrel.parent = g;
    longBarrel.position.set(0, 0.018, 0.54);
    longBarrel.material = steel;

    const bigScope = MeshBuilder.CreateCylinder('boraScope', { diameter: 0.052, height: 0.3 }, this.scene);
    bigScope.rotation.x = Math.PI / 2;
    bigScope.parent = g;
    bigScope.position.set(0, 0.082, 0.04);
    bigScope.material = steel;

    const frontLens = MeshBuilder.CreateSphere('boraLens', { diameter: 0.046 }, this.scene);
    frontLens.parent = bigScope;
    frontLens.position.y = 0.145;
    frontLens.material = lens;

    g.getChildMeshes().forEach((m) => (m.isPickable = false));
    return g;
  }

  public setActiveWeapon(idx: number): void {
    this.models.forEach((m, i) => m.setEnabled(i === idx));
  }
}
