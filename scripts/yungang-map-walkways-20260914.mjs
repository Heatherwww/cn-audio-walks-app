// 窟前步道连通性 + 关键要素几何摘要
import fs from "node:fs";
const j = JSON.parse(fs.readFileSync("data/geo-source/yungang-osm-raw-20260914.json", "utf8"));

const cave = (el) => el.tags?.natural === "cave_entrance";
const CAVES = j.elements.filter(cave).map((el) => ({ name: el.tags.name, lat: el.lat, lon: el.lon }));

// 窟区核心范围
const inCore = (lat, lon) => lat > 40.1045 && lat < 40.1125 && lon > 113.118 && lon < 113.133;

console.log("== 窟区 highway 一览 (core zone) ==");
for (const el of j.elements.filter((e) => e.tags?.highway && e.geometry)) {
  const g = el.geometry;
  const mid = g[Math.floor(g.length / 2)];
  if (!inCore(mid.lat, mid.lon)) continue;
  const t = el.tags;
  console.log(`way/${el.id} ${t.highway}${t.name ? " " + t.name : ""}${t.surface ? " " + t.surface : ""} pts=${g.length} [${g[0].lat.toFixed(5)},${g[0].lon.toFixed(5)}]->[${g[g.length - 1].lat.toFixed(5)},${g[g.length - 1].lon.toFixed(5)}]`);
}

console.log("\n== 博物馆建筑几何 ==");
const museum = j.elements.find((e) => e.id === 378457891);
console.log(JSON.stringify(museum.geometry.map((p) => [+p.lat.toFixed(6), +p.lon.toFixed(6)])));

console.log("\n== 莲花大道几何 ==");
const lotus = j.elements.find((e) => e.id === 184229827);
console.log(JSON.stringify(lotus.geometry.map((p) => [+p.lat.toFixed(6), +p.lon.toFixed(6)])));

console.log("\n== 崖线几何 ==");
for (const id of [1409427696, 1409427697]) {
  const w = j.elements.find((e) => e.id === id);
  console.log(`way/${id}: ` + JSON.stringify(w.geometry.map((p) => [+p.lat.toFixed(5), +p.lon.toFixed(5)])));
}

console.log("\n== 水体几何摘要 ==");
for (const el of j.elements.filter((e) => (e.tags?.natural === "water" || e.tags?.waterway) && e.geometry)) {
  const g = el.geometry;
  console.log(`way/${el.id} ${el.tags.natural || el.tags.waterway} ${el.tags.name || el.tags.water || ""} pts=${g.length}`);
  console.log("  " + JSON.stringify(g.map((p) => [+p.lat.toFixed(5), +p.lon.toFixed(5)])));
}

console.log("\n== 灵岩寺/千佛殿/入口 ==");
for (const el of j.elements.filter((e) => [184229839, 4346563289, 936128327].includes(e.id))) {
  console.log(`${el.type}/${el.id} ${el.tags.name || el.tags.entrance} geom=` + JSON.stringify((el.geometry || [el]).map((p) => [+(p.lat).toFixed(5), +(p.lon).toFixed(5)])));
}

console.log("\n== 窟区建筑 (lat>40.108, lon 113.119-113.133) ==");
for (const el of j.elements.filter((e) => e.tags?.building && e.geometry)) {
  const g = el.geometry;
  const cx = g.reduce((s, p) => s + p.lat, 0) / g.length, cy = g.reduce((s, p) => s + p.lon, 0) / g.length;
  if (cx > 40.108 && cy > 113.119 && cy < 113.133) console.log(`way/${el.id} name=${el.tags.name || "-"} pts=${g.length} c=${cx.toFixed(5)},${cy.toFixed(5)}`);
}

console.log("\n== 保护区边界 ==");
const prot = j.elements.find((e) => e.id === 366453832);
console.log(`pts=${prot.geometry.length} bbox lat ${Math.min(...prot.geometry.map((p) => p.lat)).toFixed(4)}..${Math.max(...prot.geometry.map((p) => p.lat)).toFixed(4)} lon ${Math.min(...prot.geometry.map((p) => p.lon)).toFixed(4)}..${Math.max(...prot.geometry.map((p) => p.lon)).toFixed(4)}`);

console.log("\n== 城墙(云冈堡围墙?) ==");
for (const el of j.elements.filter((e) => e.tags?.barrier === "wall" || e.tags?.barrier === "fence")) {
  const g = el.geometry || [];
  const cx = g.reduce((s, p) => s + p.lat, 0) / g.length, cy = g.reduce((s, p) => s + p.lon, 0) / g.length;
  console.log(`way/${el.id} ${el.tags.barrier} pts=${g.length} c=${cx.toFixed(5)},${cy.toFixed(5)}`);
}
