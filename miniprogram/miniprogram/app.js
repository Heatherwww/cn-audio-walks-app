App({
  globalData: {
    // Audio/detail JSON streams from jsDelivr (backed by the GitHub mirror repo),
    // so the GitHub Pages artifact stays under the 1 GB limit. cdn.jsdelivr.net is
    // unreachable on some Chinese ISPs, so we keep mirror hosts and rotate on
    // failure. EVERY host here must be added to the mini program's request AND
    // downloadFile legal-domain whitelists in the mp.weixin.qq.com admin console,
    // otherwise real-device playback fails for non-developers.
    cdnBases: [
      "https://cdn.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/",
      "https://fastly.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/",
      "https://testingcf.jsdelivr.net/gh/Heatherwww/cn-audio-walks@main/"
    ],
    cdnIndex: 0
  },

  cdnUrl(path) {
    return this.globalData.cdnBases[this.globalData.cdnIndex] + path;
  },

  // Returns true when a fallback host exists and has been selected.
  rotateCdn() {
    const next = this.globalData.cdnIndex + 1;
    if (next >= this.globalData.cdnBases.length) return false;
    this.globalData.cdnIndex = next;
    return true;
  }
});
