import type { CapacitorConfig } from '@capacitor/cli'

/** Wraps the web app (dist/) into a native iPhone app. Built by .github/workflows/ios.yml. */
const config: CapacitorConfig = {
  appId: 'io.github.jomanaessmat.levelup',
  appName: 'Level Up',
  webDir: 'dist',
  ios: {
    contentInset: 'never',
    backgroundColor: '#111318',
    scheme: 'Level Up',
  },
  plugins: {
    LocalNotifications: {
      sound: 'default',
    },
  },
}

export default config
