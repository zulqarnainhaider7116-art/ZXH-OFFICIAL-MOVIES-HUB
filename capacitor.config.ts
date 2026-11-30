import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.zxh.official.movieshub",
  appName: "ZXH OFFICIAL",
  webDir: "mobile-dist",
  backgroundColor: "#08090c",
  android: { allowMixedContent: false },
  plugins: {
    SplashScreen: { launchShowDuration: 0, backgroundColor: "#08090c" },
    StatusBar: { style: "DARK", backgroundColor: "#08090c" }
  }
};

export default config;
