const store = require("../../data/routes.js");

Page({
  data: { city: null, routes: [], introPlaying: false },
  onLoad(options) {
    const city = store.cities.find((item) => item.id === options.city) || store.cities[0];
    wx.setNavigationBarTitle({ title: city.name });
    this.setData({ city, routes: store.routes.filter((route) => route.cityId === city.id) });
    this.introAudio = wx.createInnerAudioContext();
    this.introAudio.onEnded(() => this.setData({ introPlaying: false }));
    this.introAudio.onError(() => {
      const app = getApp();
      if (this.currentPath && app.rotateCdn()) {
        this.introAudio.src = app.cdnUrl(this.currentPath);
        if (this.data.introPlaying) this.introAudio.play();
        return;
      }
      wx.showToast({ title: "城市开场加载失败，请切换网络重试", icon: "none" });
      this.setData({ introPlaying: false });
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
    this.currentPath = `audio-assets/cities/${this.data.city.id}.mp3`;
    this.introAudio.src = app.cdnUrl(this.currentPath);
    this.introAudio.play();
    this.setData({ introPlaying: true });
  }
});
