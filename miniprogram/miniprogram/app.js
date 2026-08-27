App({
  globalData: {
    // Audio streams from jsDelivr (backed by the GitHub mirror repo), so the
    // GitHub Pages artifact stays under the 1 GB limit. Add
    // https://cdn.jsdelivr.net to the mini program's downloadFile legal-domain
    // whitelist in the mp.weixin.qq.com admin console before real-device playback.
    audioBaseUrl: "https://cdn.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/"
  }
});
