import { Color3, MeshBuilder, Scene, StandardMaterial, Vector3 } from '@babylonjs/core';

export type FireMode = 'OTOMATİK' | 'TEKLİ';
export type ScopeType = 'Lazer' | '2x' | '4x' | '8x';

export class WeaponAttachments {
  public fireMode: FireMode = 'OTOMATİK';
  public scope: ScopeType = '2x';
  public hasCompensator = true;
  public hasVerticalGrip = true;
  public hasExtendedMag = true;

  private readonly scopes = new Array<ScopeType>('Lazer', '2x', '4x', '8x');

  public toggleFireMode(): FireMode {
    this.fireMode = this.fireMode === 'OTOMATİK' ? 'TEKLİ' : 'OTOMATİK';
    return this.fireMode;
  }

  public cycleScope(): ScopeType {
    const idx = this.scopes.indexOf(this.scope);
    this.scope = this.scopes.at((idx + 1) % this.scopes.length)!;
    return this.scope;
  }

  public getScopeFov(): number {
    if (this.scope === '8x') return 0.22;
    if (this.scope === '4x') return 0.38;
    if (this.scope === '2x') return 0.56;
    return 0.72;
  }

  public getRecoilMultiplier(): number {
    let mult = 1.0;
    if (this.hasCompensator) mult *= 0.82;
    if (this.hasVerticalGrip) mult *= 0.78;
    return mult;
  }

  public getBonusMagSize(): number {
    return this.hasExtendedMag ? 10 : 0;
  }

  // Sis Bombası (Smoke Grenade) bulutu oluşturma
  public deploySmokeScreen(scene: Scene, pos: Vector3): void {
    const smoke = MeshBuilder.CreateSphere('smokeCloud', { diameter: 11, segments: 12 }, scene);
    smoke.position.set(pos.x, pos.y + 2.5, pos.z);
    const mat = new StandardMaterial('smokeCloudMat', scene);
    mat.diffuseColor = new Color3(0.82, 0.84, 0.86);
    mat.alpha = 0.78;
    smoke.material = mat;
    smoke.isPickable = false;
    setTimeout(() => smoke.dispose(), 14000);
  }
}
