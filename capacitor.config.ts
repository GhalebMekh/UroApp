import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor configuration for the native wrap (Sprint 3 — see CLAUDE.md).
 *
 * The iOS project lives in ios/ (Swift Package Manager, not CocoaPods) and was
 * generated on Windows. It is built in the cloud by codemagic.yaml, so no local
 * Mac is required. After changing web code or plugins:
 *   npm run build
 *   npx cap sync ios
 */
const config: CapacitorConfig = {
  appId: 'com.uroapp.clinical',
  appName: 'UroApp',
  webDir: 'dist',
  ios: {
    // Edge to edge: the page headers run under the status bar, and the CSS
    // handles the insets itself (viewport-fit=cover + env(safe-area-inset-*)
    // on the top bar, bottom nav and headers). 'always' would inset the web
    // view as well and zero those env() values.
    contentInset: 'never',
    // Navy behind the web view, so loading and overscroll never flash white.
    backgroundColor: '#0A1628',
  },
  // Android project in android/ (added 2026-12-07). After web or plugin changes:
  //   npm run build
  //   npx cap sync android
  android: {
    // Same navy behind the web view as iOS, so loading never flashes white.
    backgroundColor: '#0A1628',
  },
  plugins: {
    // White status-bar and gesture-bar icons on the navy app, whatever the
    // phone's light/dark setting. Android otherwise follows the system theme
    // and draws dark icons in light mode, unreadable on navy. Same look as
    // iOS's UIStatusBarStyleLightContent in Info.plist.
    SystemBars: { style: 'DARK' },
  },
};

export default config;
