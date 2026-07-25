import type { CapacitorConfig } from '@capacitor/cli';

// Capacitor shell configuration.
//
// `webDir: 'dist'` points at the Vite production build — run `npm run build:fast`
// (or `npm run cap:sync`, which does it for you) before `npx cap sync`, or the
// native shells will bundle stale/empty web assets.
const config: CapacitorConfig = {
  appId: 'com.mindscape.game3d',
  appName: 'MindScape 3D',
  webDir: 'dist',
  backgroundColor: '#F3EFFB',
  // Portrait-only, per the game design brief — puzzles are laid out for a
  // tall aspect ratio and never need to rotate.
  android: {
    backgroundColor: '#F3EFFB',
    allowMixedContent: false
  },
  ios: {
    backgroundColor: '#F3EFFB',
    contentInset: 'always'
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 400,
      backgroundColor: '#F3EFFB',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP'
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#F3EFFB',
      overlaysWebView: false
    }
  }
};

export default config;
