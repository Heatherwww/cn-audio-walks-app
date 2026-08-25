import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "dev.workers.wangrhheather.cnaudiowalks",
  appName: "中国耳游",
  webDir: "dist/client",
  server: {
    url: "https://cn-audio-walks.chinaaudioguide.workers.dev",
    cleartext: false,
  },
};

export default config;
