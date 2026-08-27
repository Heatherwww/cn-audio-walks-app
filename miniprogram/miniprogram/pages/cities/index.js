const store = require("../../data/routes.js");

Page({
  data: {
    cities: store.cities.map((city) => ({
      ...city,
      routeCount: store.routes.filter((route) => route.cityId === city.id).length,
      stopCount: store.routes
        .filter((route) => route.cityId === city.id)
        .reduce((sum, route) => sum + route.stops.length, 0)
    }))
  },
  openCity(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/routes/index?city=${id}` });
  }
});
