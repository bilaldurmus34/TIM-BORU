import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.timboru.battleroyale',
  appName: 'TIM-BORU',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
