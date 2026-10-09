import fs from 'node:fs';
const base = fs.readFileSync('miniprogram/tests/route-runtime-regression.mjs', 'utf8');
const extra = `
page.renderMapCanvas = () => {};
page.playAsset(page.data.route.audio.stops['0'], 'stop');
page.setData({progressSec:42, progressLabel:'0:42'});
page.togglePlay();
page.togglePlay();
console.log('resume-progress-expected42-actual', page.data.progressSec);
page.data.route.stops.push({title:'second',xy:[2,2]});
page.data.route.audio.stops['1']={src:'second.mp3',durationSeconds:100};
page.setData({playing:true,tourMode:false,stopIndex:0});
let stopCalls=0;page.narration.stop=()=>{stopCalls++};
page.nextStop();
console.log('next-stop-state',JSON.stringify({stopIndex:page.data.stopIndex,playing:page.data.playing,currentPath:page.currentPath,stopCalls}));
`;
await import('data:text/javascript;base64,'+Buffer.from(base+extra).toString('base64'));
