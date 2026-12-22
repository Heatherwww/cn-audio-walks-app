const store = require("../../data/routes.js");

Page({
  onImageError(event) {
    getApp().retryImage(this, event);
  },
  data: { city: null, routes: [], introPlaying: false, introError: "" },
  onLoad(options) {
    const city = store.cities.find((item) => item.id === options.city) || store.cities[0];
    wx.setNavigationBarTitle({ title: city.name });
    this.setData({ city, routes: store.routes.filter((route) => route.cityId === city.id) });
    this.introAudio = wx.createInnerAudioContext();
    this.introAudio.onEnded(() => this.setData({ introPlaying: false }));
    this.introAudio.onCanplay(() => {
      // A host that reached canplay is healthy: clear any earlier failure state.
      if (this.data.introError) this.setData({ introError: "" });
    });
    this.introAudio.onError((res) => {
      const app = getApp();
      if (this.currentPath && app.rotateCdn()) {
        this.introAudio.src = app.cdnUrl(this.currentPath);
        if (this.data.introPlaying) this.introAudio.play();
        return;
      }
      // All mirror hosts failed. Keep the failure visible (host + platform code)
      // and recoverable: the next tap on the button sweeps every mirror again.
      const host = this.introAudio.src ? String(this.introAudio.src).replace(/^https?:\/\//, "").split("/")[0] : "";
      const code = res && (res.errCode || res.errMsg) ? `（${res.errCode || res.errMsg}）` : "";
      this.setData({ introPlaying: false, introError: `城市开场加载失败${host ? `：${host}` : ""}${code}` });
    });
  },
  onHide() {
    // navigateTo keeps this page alive; silence the city intro so it does not
    // overlap with the route page narration.
    if (this.introAudio) this.introAudio.pause();
    this.setData({ introPlaying: false });
  },
  onUnload() {
    this.introAudio && this.introAudio.destroy();
  },
  openRoute(event) {
    const { id } = event.currentTarget.dataset;
    if (this.introAudio) this.introAudio.pause();
    this.setData({ introPlaying: false });
    wx.navigateTo({ url: `/pages/route/index?route=${id}` });
  },
  toggleCityIntro() {
    if (this.data.introPlaying) {
      this.introAudio.pause();
      this.setData({ introPlaying: false });
      return;
    }
    const app = getApp();
    // A route can keep playing after navigation back to the city list.
    const guide = wx.getBackgroundAudioManager?.();
    if (guide && guide.paused === false) guide.pause();
    // A user-initiated (re)try always sweeps the mirror list from the top;
    // without this reset a past failure pins cdnIndex on the last (dead) host
    // and every later tap fails instantly with no way out.
    app.globalData.cdnIndex = 0;
    this.currentPath = `audio-assets/cities/${this.data.city.id}.mp3`;
    this.introAudio.src = app.cdnUrl(this.currentPath);
    this.introAudio.play();
    this.setData({ introPlaying: true, introError: "" });
  }
});
