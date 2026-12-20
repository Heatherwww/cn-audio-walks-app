const store = require("../../data/routes.js");

const PROVINCES = {
  datong: "山西", jinzhong: "山西", taiyuan: "山西", xinzhou: "山西", shuozhou: "山西", yuncheng: "山西",
  beijing: "北京", shanghai: "上海", xian: "陕西", chengdu: "四川",
  hangzhou: "浙江", suzhou: "江苏", nanjing: "江苏",
  guilin: "广西", chongqing: "重庆", guangzhou: "广东", shijiazhuang: "河北",
  wuwei: "甘肃", zhangye: "甘肃", jiayuguan: "甘肃"
};

function buildDirectory() {
  const cities = store.cities.map((city) => ({
    ...city,
    province: PROVINCES[city.id] || "其他",
    routeCount: store.routes.filter((route) => route.cityId === city.id).length,
    stopCount: store.routes
      .filter((route) => route.cityId === city.id)
      .reduce((sum, route) => sum + route.stops.length, 0)
  }));
  const provinces = [];
  cities.forEach((city) => {
    let group = provinces.find((item) => item.name === city.province);
    if (!group) {
      group = { name: city.province, cities: [] };
      provinces.push(group);
    }
    group.cities.push(city);
  });
  return { cities, provinces };
}

const directory = buildDirectory();

Page({
  onImageError(event) {
    getApp().retryImage(this, event);
  },
  data: {
    provinces: directory.provinces,
    query: "",
    resultCities: [],
    resultRoutes: [],
    searching: false
  },

  onSearch(event) {
    const query = (event.detail.value || "").trim();
    if (!query) {
      this.setData({ query: "", searching: false, resultCities: [], resultRoutes: [] });
      return;
    }
    const q = query.toLowerCase();
    const resultCities = directory.cities.filter((city) =>
      [city.name, city.subtitle, city.province].some((text) => (text || "").toLowerCase().includes(q))
    );
    const resultRoutes = [];
    store.routes.forEach((route) => {
      const haystack = [route.title, route.theme, route.start, route.end, ...route.stops.map((s) => s.title)].join(" ").toLowerCase();
      if (haystack.includes(q)) {
        resultRoutes.push({
          id: route.id,
          cityId: route.cityId,
          cityName: route.cityName,
          title: route.title,
          theme: route.theme,
          path: `${route.start} → ${route.end}`
        });
      }
    });
    this.setData({ query, searching: true, resultCities, resultRoutes });
  },

  clearSearch() {
    this.setData({ query: "", searching: false, resultCities: [], resultRoutes: [] });
  },

  openCity(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/routes/index?city=${id}` });
  },

  openRoute(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/route/index?route=${id}` });
  }
});
