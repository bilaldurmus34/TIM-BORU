export class AdvancedBallistics {
  public helmetIntegrity = 100;
  public vestIntegrity = 100;

  public calculateDistanceDamage(baseDamage: number, distanceMeters: number, isSniper: boolean): number {
    if (isSniper) return baseDamage;
    const falloff = Math.max(0.55, 1.0 - (distanceMeters / 450) * 0.45);
    return Math.round(baseDamage * falloff);
  }

  public absorbIncomingDamage(rawDmg: number, currentArmor: number): { hpDamage: number; newArmor: number } {
    if (currentArmor <= 0) {
      return { hpDamage: rawDmg, newArmor: 0 };
    }
    const absorbed = Math.min(currentArmor, rawDmg * 0.65);
    const remainingHpDmg = Math.max(1, Math.round(rawDmg - absorbed));
    this.vestIntegrity = Math.max(0, this.vestIntegrity - absorbed);
    return {
      hpDamage: remainingHpDmg,
      newArmor: Math.max(0, Math.round(currentArmor - absorbed))
    };
  }
}
