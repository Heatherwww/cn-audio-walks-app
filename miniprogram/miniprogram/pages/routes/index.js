const store = require("../../data/routes.js");

Page({
  data: { city: null, routes: [] },
  onLoad(options) {
    const city = store.cities.find((item) => item.id === options.city) || store.cities[0];
    wx.setNavigationBarTitle({ title: city.name });
    this.setData({
      city,
      routes: store.routes.filter((route) => route.cityId === city.id)
    });
  },
  openRoute(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/route/index?route=${id}` });
  }
});
