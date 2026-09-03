import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "dev.workers.wangrhheather.cnaudiowalks",
  appName: "山河听路",
  webDir: "dist/client",
  server: {
    url: "https://cn-audio-walks.chinaaudioguide.workers.dev",
    cleartext: false,
  },
};

export default config;
