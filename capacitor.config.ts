import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.zxh.official.movieshub",
  appName: "ZXH OFFICIAL",
  webDir: "public",
  server: {
    url: "https://zxh-official-movies-hub.vercel.app",
    cleartext: false,
    allowNavigation: ["zxh-official-movies-hub.vercel.app"]
  },
  android: {
    allowMixedContent: false
  }
};

export default config;
