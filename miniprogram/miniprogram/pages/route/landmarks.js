// Landmark symbols follow listening order only. No relative bearing or distance is implied.
const scenes = {
  "zhangye-danxia": "bus ridge ridge ridge ridge",
  "zhangye-drum-tower": "tower street noodles park market",
  "zhangye-giant-buddha": "gate hall mural pagoda hall",
  "mati-temple": "ridge cliff stairs lookout hall",
  "muta-xilai": "pagoda yard hall hall tower",
  "heishuiguo-ruins": "gate ruins ridge beacon ruins",
  "baita-temple": "gate ruins stupa museum yard",
  "diyidun-taolaihe": "lookout beacon stairs river ridge",
  "heishan-petroglyphs": "gate ridge carving lookout gate",
  "jiayuguan-steel": "yard street park river market",
  "leitai-han-tomb": "hall stairs tomb exhibit gate",
  "luoshi-temple": "gate hall pagoda stele yard",
  "tiantishan-grottoes": "gate stairs cliff cliff museum",
  "weijin-tombs": "museum mural mural ridge tomb",
  "wuwei-museum": "museum exhibit stele mural book",
  "wuwei-wenmiao": "gate hall yard stele museum",
  "xuanbi-wall": "gate wall wall beacon ridge"
};

function landmark(ctx, type, i) {
  const ink = "#254e50", jade = "#55857a", brick = "#b45639", sand = "#dca75d", paper = "#fff4d9";
  const box = (x,y,w,h,c) => { ctx.fillStyle=c; ctx.fillRect(x,y,w,h); };
  const poly = (c,...pts) => {
    ctx.fillStyle=c;
    ctx.beginPath();
    for(let j=0;j<pts.length;j+=2) {
      if(j) ctx.lineTo(pts[j],pts[j+1]); else ctx.moveTo(pts[j],pts[j+1]);
    }
    ctx.closePath();
    ctx.fill();
  };
  const dot = (x,y,r,c) => {
    ctx.fillStyle=c; ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fill();
  };
  const roof = (w,y,c) => {
    poly(c,-w,y-3,-w*0.7,y-2,-w*0.32,y-9,w*0.32,y-9,w*0.7,y-2,w,y-3,w-4,y+1,4-w,y+1);
    box(-w*0.36,y-10,w*0.72,2,sand);
  };
  const tree = x => { box(x-1,-12,2,12,ink); dot(x,-16,7,jade); dot(x-3,-11,5,ink); };
  box(-26,-1,52,2,"#c5b597");
  if (type==="ridge" || type==="cliff") {
    const peak = [-12,5,-6,12,-2][i];
    poly("#d9ad79",-32,0,-25,-20,peak,-37,24,-25,32,0);
    for (const [j,c] of [brick,sand,"#974b38","#d48044",jade].entries()) {
      const y=-30+j*5;
      poly(c,-30,0,-24,y+12,peak,y,19,y+8,28,y+6,32,0);
    }
    if(type==="cliff") {
      for(let j=0;j<3;j++) { box(-8+j*6,-11-j*7,5,7,ink); box(-11+j*6,-5-j*7,11,2,paper); }
    }
  } else if (["tower","hall","pagoda","gate","yard","street"].includes(type)) {
    const n=type==="pagoda"?4:type==="tower"?2:1;
    if(type==="yard" || type==="street") { tree(-24); tree(24); }
    for(let j=0;j<n;j++) {
      const y=-j*(n===4?8:13), w=(n===4?11:18)-j*1.6;
      box(-w,y-13,2*w,13,brick);
      for(const k of [-1,0,1]) box(k*w*0.62-2,y-10,4,9,k===0?ink:paper);
      roof(w+7,y-12,j%2?jade:ink);
    }
    if(type==="gate") {
      box(-9,-11,18,11,paper);
      for(const x of [-22,20]) box(x,-12,3,12,brick);
    }
    if(type==="hall") {
      box(-24,-3,48,3,"#997053");
      box(-7,-5,14,5,sand);
      box(-12,-25,24,3,ink);
    }
    if(type==="pagoda") box(-1,-50,2,6,sand);
    if(type==="street") { box(-26,-10,52,10,sand); roof(29,-9,jade); box(-5,-10,10,10,ink); }
  } else if (type==="park" || type==="river") {
    dot(10,-28,7,sand); tree(-20); tree(-9);
    poly(jade,-29,0,-5,-10,25,-13,30,-6,5,0);
    box(-7,-6,23,1,paper); box(10,-9,13,1,paper);
  } else if (type==="bus") {
    box(-24,-24,48,20,ink); box(-24,-11,48,6,sand);
    for(let x=-21;x<22;x+=9) box(x,-21,7,8,paper);
    for(const x of [-15,15]) dot(x,-4,4,ink);
  } else if(type==="noodles") {
    for(const x of [-2,3]) poly(ink,x,-12,x+17,-36,x+19,-36,x+2,-12);
    poly(brick,-22,-15,22,-15,10,0,-10,0); box(-23,-17,46,3,sand); box(-11,-6,22,2,paper);
  } else if(type==="market") {
    for(const x of [-18,18]) box(x,-24,3,24,ink);
    for(let j=0;j<7;j++) box(j*7-24,-27,7,10,j%2?paper:brick);
    box(-19,-9,40,9,jade); dot(-10,-12,4,sand); dot(1,-12,4,brick);
  } else if(["wall","ruins","beacon"].includes(type)) {
    box(-25,-10,50,10,sand);
    for(let x=-25;x<25;x+=8) box(x,-14,5,6,sand);
    if(type!=="ruins") {
      poly(brick,-14,0,-9,-29,10,-29,15,0); box(-3,-14,6,14,ink);
      if(type==="wall") roof(16,-27,ink);
    }
  } else if(type==="stairs" || type==="lookout") {
    for(let j=0;j<6;j++) box(-24+8*j,-5*j-4,8,5*j+4,j%2?jade:ink);
    if(type==="lookout") {box(0,-32,27,3,brick); box(3,-40,2,8,brick);box(23,-40,2,8,brick);box(2,-40,24,2,brick);}
  } else if(type==="stupa") {
    box(-15,-7,30,7,sand);dot(0,-16,11,"#bfaa85");dot(0,-16,9,paper);box(-4,-36,8,13,sand);dot(0,-38,3,ink);
  } else if(type==="tomb") {
    dot(0,-2,21,sand);dot(0,-2,14,ink);box(-22,0,44,20,"#f7f2e6");
  } else if(type==="museum") {
    box(-23,-26,46,26,jade);box(-27,-30,54,6,ink);
    for(let x=-19;x<22;x+=6) box(x,-23,3,20,paper);
    box(-6,-14,12,14,ink);
  } else if(type==="book") {
    for(let j=0;j<3;j++) {box(-19+j*2,-8-j*9,38,8,ink);box(-17+j*2,-7-j*9,36,5,paper);}
  } else if(type==="stele") {
    box(-15,-5,30,5,jade);dot(0,-27,10,ink);box(-10,-27,20,22,ink);
    for(const x of [-5,0,5]) box(x,-26,1,15,sand);
  } else if(type==="exhibit") {
    box(-19,-5,38,5,ink);poly(jade,-14,-29,14,-29,8,-7,-8,-7);box(-16,-30,32,3,sand);box(-12,-20,24,3,sand);
  } else {
    box(-22,-31,44,30,ink);box(-20,-29,40,26,type==="carving"?"#997053":brick);
    dot(-10,-21,4,sand);poly(paper,-18,-6,0,-21,6,-13,12,-18,18,-6);
  }
}

module.exports = function drawLandmarks(ctx, page, layout) {
  const symbols = scenes[page.data.route.id];
  if (!symbols) return false;
  const w=page.canvasCssWidth, h=page.canvasCssHeight;
  const shuttle=layout.legModes.every(mode=>mode==="shuttle");
  const color=shuttle?"#206a78":"#a64c35";
  // Stagger the landmarks around a single sequence to keep names clear at 280px.
  const points=symbols.split(" ").map((type,i)=>({
    type, x: 45+i*(w-90)/4, y:h/2+(i%2?12:-12)
  }));
  ctx.save();
  ctx.lineJoin="round";
  ctx.lineWidth=3;
  ctx.strokeStyle=color;
  if(shuttle) ctx.setLineDash([6,4]);
  ctx.beginPath();
  points.forEach(({x,y},i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.stroke();
  ctx.setLineDash([]);
  points.forEach(({x,y,type},i)=>{
    const active=i===page.data.stopIndex && !page.data.introSelected;
    const bottom=i%2===1;
    ctx.save();
    ctx.translate(x,y+(bottom?72:-43));
    const scale=Math.min(1,(h/2-60)/52,(w-90)/160);
    ctx.scale(scale,scale);
    landmark(ctx,type,i);
    ctx.restore();
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillStyle=active?color:"#203f3b";
    ctx.font=active?"bold 12px sans-serif":"12px sans-serif";
    ctx.fillText(layout.labels[i],x,y+(bottom?86:-30),Math.min(84,(w-90)/2-4));
    ctx.beginPath();
    ctx.arc(x,y,active?17:14,0,2*Math.PI);
    ctx.fillStyle=active?color:"#fffaf0";
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle=active?"#fff":color;
    ctx.font="bold 14px sans-serif";
    ctx.fillText(String(i+1),x,y);
  });
  ctx.restore();
  page.introPoint=null;
  page.stopPoints=points;
  return true;
};
