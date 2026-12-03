import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kigo.app',
  appName: 'Kigo',
  webDir: 'dist',
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      backgroundColor: '#0f172a',
      style: 'LIGHT',
    },
  },
};

export default config;
