// 复现 renderGeoLayoutMap 的 marker 散布算法（与 pages/route/index.js 逐行同构），诊断 24 次迭代是否收敛
const detail = require("../../../miniprogram-data/yungang.json");
const layout = detail.layout;
const cssW = 390.4, cssH = 230; // 模拟器实测画布 css 尺寸

function mapTransform() {
  const w = layout.geoFit;
  const winW = w.maxX - w.minX, winH = w.maxY - w.minY;
  const scale = Math.min(cssW / winW, cssH / winH);
  const padX = (cssW / scale - winW) / 2, padY = (cssH / scale - winH) / 2;
  return { minX: w.minX - padX, minY: w.minY - 170 - padY, scale };
}
const t = mapTransform();
const toCanvas = (x, y) => [(x - t.minX) * t.scale, (y - 170 - t.minY) * t.scale];

function spread(selIdx, mv, maxIter) {
  const R = { stop: 12 / mv.scale };
  const isSel = (m) => m.kind === "stop" && m.i === selIdx;
  const outerScr = (m) => (m.kind === "intro" ? 9 : isSel(m) ? 16.5 : 12);
  const items = layout.stopsXy.map((pt, i) => {
    const p = toCanvas(pt[0], pt[1]);
    return { kind: "stop", i, tx: p[0], ty: p[1], x: p[0], y: p[1] };
  });
  if (layout.introXy) {
    const p = toCanvas(layout.introXy[0], layout.introXy[1]);
    items.unshift({ kind: "intro", i: -1, tx: p[0], ty: p[1], x: p[0], y: p[1] });
  }
  const scr = items.map((m) => ({ m, x: mv.ox + m.tx * mv.scale, y: mv.oy + m.ty * mv.scale, dx: 0, dy: 0 }));
  let iters = 0;
  for (let it = 0; it < maxIter; it++) {
    iters = it + 1;
    let moved = false;
    for (let i = 0; i < scr.length; i++) {
      for (let j = i + 1; j < scr.length; j++) {
        const a = scr[i], b = scr[j];
        const minSep = outerScr(a.m) + outerScr(b.m) + 6;
        let dx = b.x - a.x, dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= minSep) continue;
        if (d < 0.01) { dx = 1; dy = 0; d = 1; }
        const px = -dy / d, py = dx / d;
        const push = (minSep - d) / 2 + 0.5;
        a.x -= px * push; a.y -= py * push;
        b.x += px * push; b.y += py * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  scr.forEach((s) => { s.m.x = (s.x - mv.ox) / mv.scale; s.m.y = (s.y - mv.oy) / mv.scale; });
  // 测最小外缘间隙（屏幕 px）
  let worst = Infinity, pair = "";
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    const ax = mv.ox + a.x * mv.scale, ay = mv.oy + a.y * mv.scale;
    const bx = mv.ox + b.x * mv.scale, by = mv.oy + b.y * mv.scale;
    const gap = Math.hypot(ax - bx, ay - by) - (outerScr(a) + outerScr(b));
    if (gap < worst) { worst = gap; pair = `${a.kind === "intro" ? "intro" : "s" + (a.i + 1)}-${b.kind === "intro" ? "intro" : "s" + (b.i + 1)}`; }
  }
  return { iters, worst: worst.toFixed(2), pair, converged: iters < maxIter };
}

for (const maxIter of [24, 60, 200]) {
  for (const sel of [1, 2, 3]) {
    for (const scale of [1, 3, 5]) {
      const mv = { scale, ox: 0, oy: 0 };
      const r = spread(sel, mv, maxIter);
      console.log(`iter<=${maxIter} sel=s${sel + 1} zoom=${scale}: iters=${r.iters} converged=${r.converged} worstGap=${r.worst}px pair=${r.pair}`);
    }
  }
}
