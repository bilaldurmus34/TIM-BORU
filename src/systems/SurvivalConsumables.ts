export class SurvivalConsumables {
  public energy = 40; // 0 - 100 arası Boost barı
  public painkillers = 2;
  public energyDrinks = 3;

  public usePainkiller(): boolean {
    if (this.painkillers <= 0 || this.energy >= 100) return false;
    this.painkillers--;
    this.energy = Math.min(100, this.energy + 60);
    return true;
  }

  public useEnergyDrink(): boolean {
    if (this.energyDrinks <= 0 || this.energy >= 100) return false;
    this.energyDrinks--;
    this.energy = Math.min(100, this.energy + 40);
    return true;
  }

  public update(dt: number, currentHp: number): { newHp: number; speedBonus: number } {
    let hp = currentHp;
    let speedBonus = 1.0;

    if (this.energy > 0) {
      this.energy = Math.max(0, this.energy - dt * 1.4);
      if (hp < 100) hp = Math.min(100, hp + dt * 2.5);
      if (this.energy > 60) speedBonus = 1.14; // %14 koşu hızı artışı
    }

    return { newHp: hp, speedBonus };
  }
}
