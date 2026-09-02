const store = require("../../data/routes.js");

Page({
  data: { city: null, routes: [], introPlaying: false },
  onLoad(options) {
    const city = store.cities.find((item) => item.id === options.city) || store.cities[0];
    wx.setNavigationBarTitle({ title: city.name });
    this.setData({ city, routes: store.routes.filter((route) => route.cityId === city.id) });
    this.introAudio = wx.createInnerAudioContext();
    this.introAudio.onEnded(() => this.setData({ introPlaying: false }));
    this.introAudio.onError(() => this.setData({ introPlaying: false }));
  },
  onUnload() {
    this.introAudio && this.introAudio.destroy();
  },
  openRoute(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/route/index?route=${id}` });
  },
  toggleCityIntro() {
    if (this.data.introPlaying) {
      this.introAudio.pause();
      this.setData({ introPlaying: false });
      return;
    }
    const app = getApp();
    this.introAudio.src = `${app.globalData.audioBaseUrl}audio-assets/cities/${this.data.city.id}.mp3`;
    this.introAudio.play();
    this.setData({ introPlaying: true });
  }
});
