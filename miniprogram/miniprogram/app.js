App({
  globalData: {
    // Audio/detail JSON streams primarily from jsDelivr (backed by the GitHub mirror repo),
    // so the GitHub Pages artifact stays under the 1 GB limit. cdn.jsdelivr.net is
    // unreachable on some Chinese ISPs, so we keep mirror hosts and rotate on
    // failure. EVERY host here must be added to the mini program's request AND
    // downloadFile legal-domain whitelists in the mp.weixin.qq.com admin console,
    // otherwise real-device playback fails for non-developers.
    //
    // 2026-09-15: jsDelivr@gh fetches uncached files from the repo archive and
    // refuses repos >50 MB ("Package size exceeded the configured limit of 50 MB",
    // intermittent per edge/host — e.g. audio-assets/cities/suzhou.mp3 flipping
    // 200↔403 on fastly/testingcf). The repo now holds ~2.2 GB of audio, so every
    // jsDelivr cache miss can 403 until re-cached. raw.githubusercontent.com reads
    // git blobs directly (no repo-size limit, Range supported, always fresh), so it
    // is the last-resort host after the three jsDelivr fronts.
    cdnBases: [
      "https://cdn.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/",
      "https://fastly.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/",
      "https://testingcf.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/",
      "https://raw.githubusercontent.com/Heatherwww/cn-audio-walks/main/"
    ],
    cdnIndex: 0,
    // Dev-only local preview override. Only the develop build running in the
    // desktop devtools may use 127.0.0.1:8777; develop builds on a real iOS or
    // Android device must keep using the CDN. Trial/release builds always use
    // the CDN mirrors above. Set a non-empty string here to force/override.
    devBaseUrl: (() => {
      try {
        if (
          typeof wx !== "undefined" &&
          typeof wx.getAccountInfoSync === "function" &&
          typeof wx.getSystemInfoSync === "function"
        ) {
          const info = wx.getAccountInfoSync();
          const system = wx.getSystemInfoSync();
          if (
            info &&
            info.miniProgram &&
            info.miniProgram.envVersion === "develop" &&
            system &&
            system.platform === "devtools"
          ) {
            return "http://127.0.0.1:8777/";
          }
        }
      } catch (error) {}
      return "";
    })()
  },

  cdnUrl(path) {
    if (this.globalData.devBaseUrl) return this.globalData.devBaseUrl + path;
    return this.globalData.cdnBases[this.globalData.cdnIndex] + path;
  },

  // Retry each image independently so a broken cover cannot switch the audio host.
  retryImage(page, event) {
    const { field, src } = event.currentTarget.dataset;
    const bases = this.globalData.cdnBases;
    const index = bases.findIndex((base) => src.startsWith(base));
    if (index < 0) return;
    const current = field.split(/[.\[\]]+/).filter(Boolean)
      .reduce((value, key) => value && value[key], page.data);
    if (current !== src) return;
    const path = src.slice(bases[index].length);
    page.setData({ [field]: bases[index + 1] ? bases[index + 1] + path : "" });
  },

  // Returns true when a fallback host exists and has been selected.
  rotateCdn() {
    if (this.globalData.devBaseUrl) return false;
    const next = this.globalData.cdnIndex + 1;
    if (next >= this.globalData.cdnBases.length) return false;
    this.globalData.cdnIndex = next;
    return true;
  }
});
