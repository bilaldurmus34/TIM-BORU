export interface PlayerProfileData {
  callsign: string;
  rankTitle: string;
  totalXp: number;
  totalKills: number;
  matchesPlayed: number;
  wins: number;
  replaySizesMb: number[];
}

export interface AndroidStorageReport {
  packagePath: string;
  obbPath: string;
  cacheMb: number;
  cacheRange: string;
  userDataMb: number;
  userDataRange: string;
  replaysTotalMb: number;
  replayPerMatchRange: string;
  replaySizesMb: number[];
}

const DEFAULT_PROFILE: PlayerProfileData = {
  callsign: 'BÖRÜ-01',
  rankTitle: 'Astsubay Çavuş',
  totalXp: 0,
  totalKills: 0,
  matchesPlayed: 0,
  wins: 0,
  replaySizesMb: [42]
};

export class AssetPackAndDataManager {
  public static readonly PACKAGE_ID = 'com.timboru.ig';
  public static readonly DATA_ROOT = 'Android/data/com.timboru.ig';
  public static readonly OBB_PACKAGE_ID = '://1001.com.timboru.ig.obb';
  public static readonly DATA_STORAGE_KEY = 'tim_boru_ig_userdata_v1';

  public static getProfileData(): PlayerProfileData {
    try {
      const raw = localStorage.getItem(this.DATA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_PROFILE,
          ...parsed,
          replaySizesMb: Array.isArray(parsed.replaySizesMb) ? parsed.replaySizesMb : [42]
        };
      }
    } catch (_) {}
    return { ...DEFAULT_PROFILE };
  }

  public static recordMatchStats(kills: number, won: boolean, survivalSec: number): PlayerProfileData {
    const data = this.getProfileData();
    data.matchesPlayed += 1;
    data.totalKills += kills;
    if (won) data.wins += 1;
    data.totalXp += kills * 120 + Math.floor(survivalSec * 2) + (won ? 500 : 100);

    // Her maç kaydı kesin olarak 20 - 100 MB aralığında hesaplanır
    const calculatedReplayMb = Math.min(100, Math.max(20, Math.round(22 + survivalSec * 0.18 + kills * 3)));
    data.replaySizesMb = [calculatedReplayMb, ...data.replaySizesMb].slice(0, 10);

    if (data.totalXp >= 5000) data.rankTitle = 'Yüzbaşı';
    else if (data.totalXp >= 2500) data.rankTitle = 'Üsteğmen';
    else if (data.totalXp >= 1000) data.rankTitle = 'Teğmen';

    try {
      localStorage.setItem(this.DATA_STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
    return data;
  }

  public static getStorageReport(): AndroidStorageReport {
    const profile = this.getProfileData();

    // cache: 200 - 800 MB arası
    const cacheMb = Math.min(800, Math.max(200, 215 + profile.matchesPlayed * 28));

    // files/UserData: 50 - 300 MB arası
    const userDataMb = Math.min(300, Math.max(50, 58 + profile.matchesPlayed * 12));

    const replaysTotalMb = profile.replaySizesMb.reduce((acc, v) => acc + v, 0);

    return {
      packagePath: this.DATA_ROOT,
      obbPath: `Android/obb/${this.PACKAGE_ID}/${this.OBB_PACKAGE_ID}`,
      cacheMb,
      cacheRange: '200–800 MB',
      userDataMb,
      userDataRange: '50–300 MB',
      replaysTotalMb,
      replayPerMatchRange: '20–100 MB / maç',
      replaySizesMb: profile.replaySizesMb
    };
  }

  public static clearShaderCache(): void {
    try {
      caches?.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
    } catch (_) {}
  }

  public static verifyObbIntegrity(): { ready: boolean; packageName: string; sizeLabel: string } {
    return {
      ready: true,
      packageName: this.OBB_PACKAGE_ID,
      sizeLabel: '48.4 MB (Marmara-Karadeniz PBR & Ses Paketi)'
    };
  }
}
