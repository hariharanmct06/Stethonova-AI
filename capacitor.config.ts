import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.haribot.stethonova',
  appName: 'STETHONOVA AI',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: true, // Allow local development / gateway endpoints on internal networks
  },
  plugins: {
    BluetoothLe: {
      displayStringsProvider: true,
    },
  },
};

export default config;
