// Diagram coordinates on a 360 x 240 drawing board, never longitude/latitude.
// Each route has a separate composition. The third value places a label above (-1)
// or below (1) the listening point. No scale, compass or turn-by-turn directions.
const plans = {
  "zhangye-danxia": ["strata", [[55,181,1],[100,91,-1],[185,57,-1],[283,99,-1],[228,179,1]]],
  "zhangye-drum-tower": ["town", [[80,73,-1],[168,73,-1],[168,154,1],[276,154,1],[276,57,-1]]],
  // Relative order of 大佛殿, 土塔 and 山西会馆 follows the M04 OSM evidence.
  // The interior chapter shares the hall instead of implying another building.
  "zhangye-giant-buddha": ["compound", [[50,158,1],[124,134,1],[155,104,-1],[235,115,1],[293,52,-1]]],
  "mati-temple": ["grotto", [[52,181,1],[107,106,1],[169,75,-1],[264,63,-1],[284,166,1]]],
  "muta-xilai": ["twin", [[77,63,-1],[77,164,1],[218,188,1],[248,117,1],[279,50,-1]]],
  "heishuiguo-ruins": ["ruins", [[65,181,1],[65,71,-1],[164,112,1],[277,58,-1],[279,178,1]]],
  "baita-temple": ["ruins", [[48,132,1],[105,59,-1],[187,94,1],[272,63,-1],[268,181,1]]],
  "diyidun-taolaihe": ["canyon", [[57,72,-1],[138,48,-1],[216,93,-1],[137,135,1],[293,86,-1]]],
  "heishan-petroglyphs": ["grotto", [[54,183,1],[110,105,1],[164,59,-1],[272,70,-1],[290,172,1]]],
  "jiayuguan-steel": ["riverside", [[65,66,-1],[160,66,-1],[256,103,-1],[208,175,1],[82,175,1]]],
  "leitai-han-tomb": ["gallery", [[60,174,1],[60,70,-1],[168,70,-1],[287,70,-1],[287,174,1]]],
  "luoshi-temple": ["compound", [[69,182,1],[76,76,-1],[175,76,-1],[278,90,-1],[246,173,1]]],
  "tiantishan-grottoes": ["lakeside", [[46,156,1],[111,91,-1],[183,105,1],[260,58,-1],[297,156,1]]],
  "weijin-tombs": ["ruins", [[54,164,1],[83,70,-1],[157,97,1],[243,60,-1],[288,166,1]]],
  "wuwei-museum": ["gallery", [[168,174,1],[60,174,1],[60,70,-1],[168,70,-1],[287,70,-1]]],
  "wuwei-wenmiao": ["compound", [[65,177,1],[86,65,-1],[179,65,-1],[277,70,-1],[275,171,1]]],
  "xuanbi-wall": ["wall", [[46,178,1],[91,112,-1],[176,73,-1],[278,49,-1],[286,171,1]]]
};

function drawGround(ctx, id, theme, points) {
  const line = (points, color, width, fill) => {
    ctx.beginPath();
    points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const rect = (x,y,w,h,fill,stroke="#cec2aa",width=0.8) => {
    ctx.fillStyle=fill;
    ctx.fillRect(x,y,w,h);
    ctx.strokeStyle=stroke;
    ctx.lineWidth=width;
    ctx.strokeRect(x,y,w,h);
  };
  const spot = (x,y,r,fill) => {
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle=fill;
    ctx.fill();
  };
  const hall = (x,y,w,h) => {
    rect(x-w/2+2,y-h/2+3,w,h,"#d5c9b5");
    rect(x-w/2,y-h/2,w,h,"#e1ceae","#bba17d");
    line([[x-w/2,y-h/2],[x-w/2+7,y],[x+w/2-7,y],[x+w/2,y+h/2]],"#c0a780",1);
    line([[x-w/2,y+h/2],[x-w/2+7,y]],"#c0a780",1);
    line([[x+w/2,y-h/2],[x+w/2-7,y]],"#c0a780",1);
  };
  const grove = (x,y,rows) => {
    for(let i=0;i<rows;i++) {
      spot(x+Math.sin(i*4)*3,y+i*11,5,"#c1d2b5");
      spot(x+Math.sin(i*4)*3-1,y+i*11-1,3.6,"#d4dfc5");
    }
  };
  const street = (path,w) => {
    line(path,"#d2c9b6",w+2);
    line(path,"#fffcf3",w);
  };
  const water = path => {
    line(path,"#95b7be",29);
    line(path,"#b8d7db",26);
    line(path,"#d5e8e6",1);
  };
  ctx.lineCap="round";
  ctx.lineJoin="round";
  if (["town","twin","compound","riverside"].includes(theme)) {
    // Urban fabric with a hierarchy of streets, blocks and planted courtyards.
    for(let row=0;row<6;row++) {
      for(let col=0;col<10;col++) {
        const x=col*39-16, y=row*46-15;
        rect(x,y,31,36,"#eae4d6","#dcd6ca");
        rect(x+3,y+3,12+((row+col)%3)*5,10,"#ddd6c6");
        rect(x+3,y+17,24,15,"#e2dac9");
      }
    }
    if(theme==="compound" || theme==="twin") {
      street([[-10,218],[370,218]],11);
      const courts=theme==="twin"?[[23,26,111,176],[190,23,146,180]]:[[24,22,311,178]];
      if(theme==="twin") street([[175,-10],[151,250]],13);
      for (const [x,y,w,h] of courts) {
        rect(x,y,w,h,"#e2e8d7","#ac9878",2);
        rect(x+17,y+12,w-34,h-23,"#f4eddc","#d2c5a7");
        for(const side of [x+9,x+w-9]) grove(side,y+11,15);
        for(const side of [x+21,x+w-30]) {
          for(let j=0;j<3;j++) rect(side,y+23+j*45,10,34,"#d4c4a8");
        }
      }
      if(id==="zhangye-giant-buddha") {
        rect(93,77,92,83,"#f8f3e6");
        hall(139,119,73,49);
        hall(210,118,20,47);
        hall(288,51,55,26);
        hall(282,93,41,14);
        hall(51,158,16,35);
        spot(235,115,17,"#c5ad89");
        spot(235,115,13,"#f1dfb6");
        grove(191,43,4);
        grove(263,137,5);
      } else {
        points.forEach(([x,y],i)=>{
          if ((id==="muta-xilai" && i===0) || (id==="luoshi-temple" && i===2)) {
            rect(x-18,y-18,36,36,"#dbc6a6");
            spot(x,y,15,"#b69166");
          } else if (id==="muta-xilai" && i===1 || id==="luoshi-temple" && i===4) {
            rect(x-23,y-21,46,36,"#f7f3e7");
          } else hall(x,y,i===0?35:48,i===0?15:26);
        });
        if(theme!=="twin") {
          hall(169,156,58,17);
          for (const x of [124,218]) grove(x,113,6);
        }
      }
    } else {
      street([[0,73],[370,73]],12);
      street([[0,154],[370,154]],9);
      for(const x of [80,168,276]) street([[x,-10],[x,250]],x===80?13:7);
      if(theme==="town") {
        rect(58,51,44,44,"#f8f2e3");
        hall(80,73,30,30);
        line([[291,110],[361,96],[361,216],[322,202],[293,168]],"#c2cfb6",1,"#dce6cc");
        grove(307,122,5);
        grove(347,111,8);
        for(let i=0;i<6;i++) rect(252,14+i*9,10,6,"#dcc1a0");
      } else {
        rect(29,38,70,55,"#f6f1e5");
        line([[94,243],[370,54]],"#d4e0c4",71);
        water([[353,-15],[338,75],[269,147],[227,191],[130,252]]);
        grove(293,82,5);
      }
    }
    return;
  }
  if(theme==="gallery") {
    // Diagram of exhibition themes, not an architectural floor plan.
    rect(21,23,319,195,"#e4dece","#b7ad99",2);
    for (const y of [37,141]) {
      for(const x of [30,138,249]) {
        rect(x,y,80,65,"#f9f5e9","#beb198",1.6);
        for (let i=0;i<3;i++) rect(x+9+22*i,y+7,15,5,"#dfcfb2");
        rect(x+62,y+20,8,30,"#d4c4ac");
      }
    }
    rect(30,112,299,18,"#f8f4e9");
    if(id==="leitai-han-tomb") {
      for(const x of [60,288]) for(let i=0;i<6;i++) line([[x-8,110+i*4],[x+8,110+i*4]],"#af9c80",1);
    }
    return;
  }
  // Relief bands are symbolic. Each group follows a different valley or ridge.
  const strata = theme==="strata";
  const rock = strata ? ["#efd3ac","#e7b18c","#f3d4a3","#d99776","#e8c59d"] : ["#e5ddcb","#dcd1bc","#e7ddc8","#d6c5aa"];
  const patches = strata ? [[42,32,104,56],[180,126,78,48],[344,39,102,66],[13,224,109,62],[332,226,72,39]]
    : theme==="ruins" ? [[0,0,135,66],[350,236,83,60]]
    : [[0,5,128,78],[195,0,96,71],[353,25,88,108],[8,230,74,49],[299,246,118,64]];
  for(const [x,y,w,h] of patches) {
    for(let k=0;k<8;k++) {
      const path=[];
      for(let j=0;j<=60;j++) {
        const a=j*Math.PI/30, r=(1-k*0.106)*(1+0.11*Math.sin(a*3+x)+0.04*Math.sin(a*7));
        path.push([x+r*w*Math.cos(a),y+r*h*Math.sin(a)-r*0.26*w*Math.cos(a)]);
      }
      line(path,strata?"#d6a179":"#cbbda3",0.65,rock[k%rock.length]);
    }
  }
  if(theme==="lakeside") line([[-5,177],[55,189],[101,149],[169,165],[208,201],[276,184],[353,194],[368,165],[370,255],[-5,255]],"#a1bfc3",1,"#bad6da");
  if(theme==="canyon") {
    const path=[[-15,130],[77,144],[132,166],[191,168],[259,139],[374,107]];
    line(path,"#d6c2a4",69);
    line(path,"#e8dac1",57);
    water(path);
  }
  if(theme==="grotto" || theme==="lakeside") {
    const cliff=[[16,113],[94,68],[160,37],[225,53],[285,29],[361,41]];
    line(cliff,"#b49a78",5);
    for(let i=0;i<cliff.length-1;i++){
      const [x,y]=cliff[i], [u,v]=cliff[i+1];
      for(let j=0;j<9;j++) {
        const px=x+(u-x)*j/9, py=y+(v-y)*j/9;
        line([[px,py],[px+3,py+8+j%3*2]],"#b99c78",1.4);
      }
    }
    if(id!=="heishan-petroglyphs") for(const [x,y] of points.slice(1,4)) rect(x-17,y-11,34,22,"#beaa8a");
  }
  if(theme==="wall") {
    const wall=[[6,183],[80,150],[96,96],[145,92],[182,69],[222,81],[278,49],[370,24]];
    line(wall,"#9d8463",14);
    line(wall,"#dfcaa4",10);
    for(const [x,y] of points.slice(1,4)) rect(x-13,y-13,26,26,"#c9ab7c","#9e8055",2);
  }
  if(theme==="ruins") {
    if(id==="heishuiguo-ruins") {
      for(const pts of [[[64,204],[55,71],[151,62]],[[177,60],[287,48],[293,119]],[[296,140],[300,179],[168,192]],[[151,194],[94,200]]]) {
        line(pts,"#c4a783",9);
        line(pts,"#d9bf9a",4);
      }
      rect(261,42,32,32,"#c2a47a");
    } else {
      hall(points[0][0],points[0][1],54,25);
      for(let j=0;j<3;j++) for(let k=0;k<5;k++) {
        const x=86+k*28+j*6, y=51+j*27;
        if (id==="baita-temple") rect(x,y,13,13,"#dcceae","#baa788");
        else spot(x,y,8,"#d8c9af");
      }
      if(id==="baita-temple") hall(272,63,65,32);
      else rect(265,147,46,38,"#d0b996");
    }
  }
  if(strata) {
    hall(55,181,51,22);
    for (const [x,y] of points.slice(1)) {
      spot(x,y,21,"#fff3d7");
      spot(x,y,18,"#e0c59b");
    }
  }
}

module.exports = function drawPlan(ctx, page, layout) {
  const id = page.data.route.id;
  const plan = plans[id];
  if (!plan) return false;
  const [theme,coords] = plan;
  const sx = page.canvasCssWidth / 360, sy = page.canvasCssHeight / 240;
  const zoom = page.mapView.scale;
  const transit = layout.legModes.every(mode => mode === "shuttle");
  const ink = transit ? "#156979" : "#a33e30";
  ctx.save();
  ctx.scale(sx,sy);
  drawGround(ctx,id,theme,coords);
  ctx.restore();

  const points = coords.map(([x,y,side]) => ({ x:x*sx, y:y*sy, side }));
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  points.forEach(({x,y},i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.lineWidth = 5 / zoom;
  ctx.strokeStyle = "#fffaf1";
  ctx.stroke();
  ctx.lineWidth = 2.5 / zoom;
  ctx.strokeStyle = ink;
  ctx.setLineDash((transit ? [9,5] : [4,4]).map(n=>n/zoom));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  points.forEach((p,i) => {
    const selected = i === page.data.stopIndex && !page.data.introSelected;
    const name = layout.labels[i];
    ctx.save();
    ctx.translate(p.x,p.y);
    ctx.scale(1/zoom,1/zoom);
    ctx.beginPath();
    ctx.arc(0,0,selected ? 13 : 10.5,0,Math.PI*2);
    ctx.fillStyle = selected ? ink : "#fffdf6";
    ctx.fill();
    ctx.strokeStyle = selected ? "#fffdf6" : ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = "bold 12px sans-serif";
    ctx.fillStyle = selected ? "#fff" : ink;
    ctx.fillText(String(i+1),0,0);
    ctx.font = (selected ? "bold " : "")+"12px sans-serif";
    const width = Math.min(84,ctx.measureText(name).width);
    const left = (page.mapView.ox+p.x*zoom);
    const dx = Math.max(width/2+5-left,Math.min(0,page.canvasCssWidth-left-width/2-5));
    const dy = p.side*24;
    // Keep captions attached when a marker pans outside the viewport.
    const tx = Math.abs(dx)<20 ? dx : 0;
    ctx.strokeStyle="#fffdf6";
    ctx.lineWidth=3.8;
    ctx.strokeText(name,tx,dy,width);
    ctx.fillStyle=selected?ink:"#273a37";
    ctx.fillText(name,tx,dy,width);
    p.caption={x:p.x+tx/zoom,y:p.y+dy/zoom,width:width/zoom};
    ctx.restore();
  });
  ctx.restore();
  page.introPoint=null;
  page.stopPoints=points;
  return true;
};
