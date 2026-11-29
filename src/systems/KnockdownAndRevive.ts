import { Vector3 } from '@babylonjs/core';

export class KnockdownAndRevive {
  public isKnocked = false;
  public bleedHp = 100;
  public reviveProgress = 0;
  private usedReviveThisMatch = false;

  public tryTriggerKnockdown(): boolean {
    if (this.usedReviveThisMatch || this.isKnocked) return false;
    this.isKnocked = true;
    this.usedReviveThisMatch = true;
    this.bleedHp = 100;
    this.reviveProgress = 0;
    return true;
  }

  public update(
    dt: number,
    playerPos: Vector3,
    allyPos: Vector3,
    isRevivingHeld: boolean
  ): { status: 'normal' | 'knocked' | 'revived' | 'bled_out'; prompt: string } {
    if (!this.isKnocked) return { status: 'normal', prompt: '' };

    this.bleedHp -= dt * 6.5;
    if (this.bleedHp <= 0) {
      this.isKnocked = false;
      return { status: 'bled_out', prompt: '' };
    }

    const distToAlly = Vector3.Distance(playerPos, allyPos);
    if (distToAlly < 4.5 && isRevivingHeld) {
      this.reviveProgress += dt * 34;
      if (this.reviveProgress >= 100) {
        this.isKnocked = false;
        this.reviveProgress = 0;
        return { status: 'revived', prompt: '' };
      }
      return {
        status: 'knocked',
        prompt: `🚑 Takım Arkadaşı Canlandırıyor: %${Math.round(this.reviveProgress)}`
      };
    }

    this.reviveProgress = Math.max(0, this.reviveProgress - dt * 15);
    return {
      status: 'knocked',
      prompt: `🩸 YERE YIKILDIN! (Kanama: %${Math.round(this.bleedHp)}) • Takım Arkadaşına Yaklaş ve [F] Bas!`
    };
  }
}
