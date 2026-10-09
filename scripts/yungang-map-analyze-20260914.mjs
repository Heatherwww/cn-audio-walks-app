// 分析 Overpass 原始数据: 命名 POI / 窟口 / 崖线 / 水体 / 博物馆候选
import fs from "node:fs";
const j = JSON.parse(fs.readFileSync("data/geo-source/yungang-osm-raw-20260914.json", "utf8"));

const pos = (el) => {
  if (el.lat != null) return [el.lat, el.lon];
  if (Array.isArray(el.geometry) && el.geometry.length) {
    const g = el.geometry;
    return [g.reduce((s, p) => s + p.lat, 0) / g.length, g.reduce((s, p) => s + p.lon, 0) / g.length];
  }
  return [null, null];
};

console.log("== 命名要素 ==");
for (const el of j.elements) {
  const t = el.tags || {};
  const name = t.name || t["name:zh"] || t["name:en"];
  if (!name) continue;
  const [lat, lon] = pos(el);
  const tags = Object.entries(t).filter(([k]) => !k.startsWith("name") && k !== "alt_name").map(([k, v]) => `${k}=${v}`).join(";");
  console.log(`${el.type}/${el.id} "${name}"${t["name:en"] ? " [" + t["name:en"] + "]" : ""} @ ${lat?.toFixed(6)},${lon?.toFixed(6)} :: ${tags}`);
}

console.log("\n== natural=cave_entrance (全部) ==");
for (const el of j.elements.filter((e) => e.tags?.natural === "cave_entrance")) {
  console.log(`${el.type}/${el.id} name=${el.tags.name || "-"} @ ${el.lat},${el.lon}`);
}

console.log("\n== natural=cliff ==");
for (const el of j.elements.filter((e) => e.tags?.natural === "cliff")) {
  const g = el.geometry || [];
  console.log(`${el.type}/${el.id} pts=${g.length} from ${g[0]?.lat},${g[0]?.lon} to ${g[g.length - 1]?.lat},${g[g.length - 1]?.lon} tags=${JSON.stringify(el.tags)}`);
}

console.log("\n== 水体/水道 ==");
for (const el of j.elements.filter((e) => e.tags?.natural === "water" || e.tags?.waterway)) {
  const g = el.geometry || [];
  console.log(`${el.type}/${el.id} ${el.tags.natural || el.tags.waterway} name=${el.tags.name || "-"} water=${el.tags.water || "-"} pts=${g.length} c=${pos(el).map((v) => v?.toFixed(5))}`);
}

console.log("\n== 博物馆/画廊/景点候选 ==");
for (const el of j.elements.filter((e) => ["gallery", "museum", "attraction", "viewpoint", "artwork", "information", "visitor_centre"].includes(e.tags?.tourism))) {
  const [lat, lon] = pos(el);
  console.log(`${el.type}/${el.id} tourism=${el.tags.tourism} name=${el.tags.name || "-"} @ ${lat?.toFixed(6)},${lon?.toFixed(6)}`);
}

console.log("\n== 建筑 (靠近窟区 lon>113.128) ==");
for (const el of j.elements.filter((e) => e.tags?.building)) {
  const [lat, lon] = pos(el);
  if (lon > 113.128) console.log(`${el.type}/${el.id} building=${el.tags.building} name=${el.tags.name || "-"} pts=${el.geometry?.length || 0} c=${lat?.toFixed(6)},${lon?.toFixed(6)}`);
}

console.log("\n== 停车/入口/闸机 ==");
for (const el of j.elements.filter((e) => e.tags?.amenity === "parking" || e.tags?.entrance || e.tags?.barrier)) {
  const [lat, lon] = pos(el);
  console.log(`${el.type}/${el.id} ${el.tags.amenity || el.tags.entrance || el.tags.barrier} name=${el.tags.name || "-"} @ ${lat?.toFixed(6)},${lon?.toFixed(6)}`);
}

console.log("\n== highway 分类统计 (窟区 lon>113.126) ==");
const hw = {};
for (const el of j.elements.filter((e) => e.tags?.highway)) {
  const [lat, lon] = pos(el);
  if (lon > 113.126 && lat > 40.104) hw[el.tags.highway] = (hw[el.tags.highway] || 0) + 1;
}
console.log(JSON.stringify(hw));
