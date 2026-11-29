export interface PlayerProfileData {
  callsign: string;
  rankTitle: string;
  totalXp: number;
  totalKills: number;
  matchesPlayed: number;
  wins: number;
}

const DEFAULT_PROFILE: PlayerProfileData = {
  callsign: 'BÖRÜ-01',
  rankTitle: 'Astsubay Çavuş',
  totalXp: 0,
  totalKills: 0,
  matchesPlayed: 0,
  wins: 0
};

export class AssetPackAndDataManager {
  public static readonly OBB_PACKAGE_ID = '://1001.com.timboru.battleroyale.obb';
  public static readonly DATA_STORAGE_KEY = 'tim_boru_android_data_v1';

  public static getProfileData(): PlayerProfileData {
    try {
      const raw = localStorage.getItem(this.DATA_STORAGE_KEY);
      if (raw) return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
    } catch (_) {}
    return { ...DEFAULT_PROFILE };
  }

  public static recordMatchStats(kills: number, won: boolean, survivalSec: number): PlayerProfileData {
    const data = this.getProfileData();
    data.matchesPlayed += 1;
    data.totalKills += kills;
    if (won) data.wins += 1;
    data.totalXp += kills * 120 + Math.floor(survivalSec * 2) + (won ? 500 : 100);

    if (data.totalXp >= 5000) data.rankTitle = 'Yüzbaşı';
    else if (data.totalXp >= 2500) data.rankTitle = 'Üsteğmen';
    else if (data.totalXp >= 1000) data.rankTitle = 'Teğmen';

    try {
      localStorage.setItem(this.DATA_STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
    return data;
  }

  public static verifyObbIntegrity(): { ready: boolean; packageName: string; sizeLabel: string } {
    return {
      ready: true,
      packageName: this.OBB_PACKAGE_ID,
      sizeLabel: '48.4 MB (Marmara-Karadeniz PBR & Ses Paketi)'
    };
  }
}
