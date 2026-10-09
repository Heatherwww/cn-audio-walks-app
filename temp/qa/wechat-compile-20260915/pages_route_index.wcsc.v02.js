var BASE_DEVICE_WIDTH = 750;
var isIOS=navigator.userAgent.match("iPhone");
var deviceWidth = window.screen.width || 375;
var deviceDPR = window.devicePixelRatio || 2;
var checkDeviceWidth = window.__checkDeviceWidth__ || function() {
var newDeviceWidth = window.screen.width || 375
var newDeviceDPR = window.devicePixelRatio || 2
var newDeviceHeight = window.screen.height || 375
if (window.screen.orientation && /^landscape/.test(window.screen.orientation.type || '')) newDeviceWidth = newDeviceHeight
if (newDeviceWidth !== deviceWidth || newDeviceDPR !== deviceDPR) {
deviceWidth = newDeviceWidth
deviceDPR = newDeviceDPR
}
}
checkDeviceWidth()
var eps = 1e-4;
var transformRPX = window.__transformRpx__ || function(number, newDeviceWidth) {
if ( number === 0 ) return 0;
number = number / BASE_DEVICE_WIDTH * ( newDeviceWidth || deviceWidth );
number = Math.floor(number + eps);
if (number === 0) {
if (deviceDPR === 1 || !isIOS) {
return 1;
} else {
return 0.5;
}
}
return number;
}
window.__rpxRecalculatingFuncs__ = window.__rpxRecalculatingFuncs__ || [];
var __COMMON_STYLESHEETS__ = __COMMON_STYLESHEETS__||{}
%s
var setCssToHead = function(file, _xcInvalid, info) {
var Ca = {};
var css_id;
var info = info || {};
var _C = __COMMON_STYLESHEETS__
function makeup(file, opt) {
var _n = typeof(file) === "string";
if ( _n && Ca.hasOwnProperty(file)) return "";
if ( _n ) Ca[file] = 1;
var ex = _n ? _C[file] : file;
var res="";
for (var i = ex.length - 1; i >= 0; i--) {
var content = ex[i];
if (typeof(content) === "object")
{
var op = content[0];
if ( op == 0 )
res = transformRPX(content[1], opt.deviceWidth) + (window.__convertRpxToVw__ ? "vw" : "px") + res;
else if ( op == 1)
res = opt.suffix + res;
else if ( op == 2 )
res = makeup(content[1], opt) + res;
}
else
res = content + res
}
return res;
}
var styleSheetManager = window.__styleSheetManager2__
var rewritor = function(suffix, opt, style){
opt = opt || {};
suffix = suffix || "";
opt.suffix = suffix;
if ( opt.allowIllegalSelector != undefined && _xcInvalid != undefined )
{
if ( opt.allowIllegalSelector )
console.warn( "For developer:" + _xcInvalid );
else
{
console.error( _xcInvalid );
}
}
Ca={};
css = makeup(file, opt);
if (styleSheetManager) {
var key = (info.path || Math.random()) + ':' + suffix
if (!style) {
styleSheetManager.addItem(key, info.path);
window.__rpxRecalculatingFuncs__.push(function(size){
opt.deviceWidth = size.width;
rewritor(suffix, opt, true);
});
}
styleSheetManager.setCss(key, css);
return;
}
if ( !style )
{
var head = document.head || document.getElementsByTagName('head')[0];
style = document.createElement('style');
style.type = 'text/css';
style.setAttribute( "wxss:path", info.path );
head.appendChild(style);
window.__rpxRecalculatingFuncs__.push(function(size){
opt.deviceWidth = size.width;
rewritor(suffix, opt, style);
});
}
if (style.styleSheet) {
style.styleSheet.cssText = css;
} else {
if ( style.childNodes.length == 0 )
style.appendChild(document.createTextNode(css));
else
style.childNodes[0].nodeValue = css;
}
}
return rewritor;
}
setCssToHead([".",[1],"route-hero { padding: ",[0,16]," ",[0,40]," 0; }\n.",[1],"eyebrow { color: #6b726d; font-size: ",[0,22],"; font-weight: 600; letter-spacing: ",[0,1],"; }\n.",[1],"route-title { font-family: \x22Songti SC\x22, \x22Noto Serif SC\x22, serif; font-size: ",[0,42],"; font-weight: 600; margin: ",[0,6]," 0; }\n.",[1],"route-path { color: #5f6760; font-size: ",[0,24],"; }\n.",[1],"route-meta { display: flex; flex-wrap: wrap; gap: ",[0,8]," ",[0,16],"; margin-top: ",[0,12],"; }\n.",[1],"route-meta-item { white-space: nowrap; color: #27332e; font-size: ",[0,24],"; font-weight: 600; background: rgba(24, 32, 29, 0.045); border-radius: ",[0,8],"; padding: ",[0,6]," ",[0,18],"; }\n.",[1],"map-hint { color: #8a918c; font-size: ",[0,22],"; padding: ",[0,14]," ",[0,40]," ",[0,4],"; }\n.",[1],"intro-link { color: #27332e; font-size: ",[0,26],"; font-weight: 600; padding: ",[0,6]," ",[0,40]," ",[0,12],"; text-decoration: underline; text-underline-offset: ",[0,6],"; }\n.",[1],"route-map { width: 100%; min-height: ",[0,440],"; display: block; }\n.",[1],"map-reset-btn { display: inline-block; margin: ",[0,12]," ",[0,40]," 0; padding: ",[0,10]," ",[0,28],"; border-radius: ",[0,8],"; border: ",[0,1]," solid rgba(24, 32, 29, 0.22); color: #27332e; font-size: ",[0,24],"; }\n.",[1],"now-bar { margin: ",[0,18]," ",[0,40]," 0; padding: ",[0,18]," 0 ",[0,16],"; border-top: ",[0,1]," solid rgba(24, 32, 29, 0.12); }\n.",[1],"now-kicker { color: #6b726d; font-size: ",[0,22],"; }\n.",[1],"now-title { font-family: \x22Songti SC\x22, \x22Noto Serif SC\x22, serif; font-size: ",[0,38],"; font-weight: 600; margin-top: ",[0,4],"; }\n.",[1],"now-cue { color: #3f4743; font-size: ",[0,28],"; margin-top: ",[0,6],"; }\n.",[1],"tour-done { margin: ",[0,20]," ",[0,40]," 0; }\n.",[1],"tour-done-title { font-weight: 600; }\n.",[1],"tour-done-text { color: #5f6760; font-size: ",[0,24],"; margin-top: ",[0,4],"; }\n.",[1],"sheet { margin: ",[0,8]," ",[0,40]," 0; padding-bottom: ",[0,300],"; display: grid; gap: ",[0,22],"; }\n.",[1],"notice { color: #6b726d; font-size: ",[0,26],"; padding: ",[0,16]," 0; }\n.",[1],"notice-error { color: #a83d31; }\n.",[1],"fact-grid { display: grid; gap: ",[0,14],"; }\n.",[1],"fact { background: rgba(24, 32, 29, 0.045); border-left: ",[0,3]," solid rgba(24, 32, 29, 0.25); padding: ",[0,12]," ",[0,18],"; }\n.",[1],"fact-label { color: #6b726d; font-size: ",[0,22],"; }\n.",[1],"fact-value { font-weight: 600; font-size: ",[0,28],"; }\n.",[1],"next-step { padding: ",[0,16]," ",[0,18],"; font-size: ",[0,28],"; line-height: 1.6; color: #27332e; background: rgba(24, 32, 29, 0.045); border-left: ",[0,3]," solid #a83d31; }\n.",[1],"chapter-list { border-top: ",[0,1]," solid rgba(24, 32, 29, 0.12); border-bottom: ",[0,1]," solid rgba(24, 32, 29, 0.12); padding: ",[0,14]," 0; }\n.",[1],"chapter-list-head { display: flex; align-items: baseline; justify-content: space-between; gap: ",[0,16],"; margin-bottom: ",[0,6],"; font-weight: 600; }\n.",[1],"chapter-list-note { color: #6b726d; font-size: ",[0,20],"; font-weight: 400; }\n.",[1],"chapter-item { display: grid; grid-template-columns: ",[0,72]," minmax(0, 1fr) ",[0,88],"; align-items: center; gap: ",[0,12],"; min-height: ",[0,88],"; padding: ",[0,12]," ",[0,8],"; color: #3f4743; border-left: ",[0,4]," solid transparent; }\n.",[1],"chapter-item-time { color: #8a918c; font-size: ",[0,20],"; font-variant-numeric: tabular-nums; }\n.",[1],"chapter-item-duration { color: #5f6760; font-size: ",[0,24],"; font-weight: 600; font-variant-numeric: tabular-nums; }\n.",[1],"chapter-item-duration { text-align: right; }\n.",[1],"chapter-item-title { min-width: 0; line-height: 1.5; }\n.",[1],"chapter-item-active { background: rgba(168, 61, 49, 0.07); border-left-color: #a83d31; }\n.",[1],"chapter-item-active .",[1],"chapter-item-title { color: #27332e; font-weight: 600; }\n.",[1],"next-btn { font-size: ",[0,28],"; }\n.",[1],"sheet-toggle { min-height: ",[0,76],"; font-size: ",[0,26],"; }\n.",[1],"transcript { max-height: ",[0,640],"; }\n.",[1],"transcript-line { padding: ",[0,12]," 0; font-size: ",[0,30],"; line-height: 1.8; color: #3f4743; }\n.",[1],"transcript-line.",[1],"pause { color: #6b726d; }\n.",[1],"transcript-mark { color: #27332e; font-weight: 600; }\n.",[1],"stop-photo { width: 100%; display: block; border-radius: ",[0,8],"; margin: ",[0,4]," 0 ",[0,18],"; background: #f3f0e8; }\n.",[1],"anchor { border: ",[0,1]," solid rgba(24, 32, 29, 0.14); border-radius: ",[0,8],"; padding: ",[0,16]," ",[0,20],"; margin-bottom: ",[0,16],"; }\n.",[1],"anchor-label { color: #6b726d; font-size: ",[0,22],"; font-weight: 600; }\n.",[1],"anchor-text { font-size: ",[0,26],"; line-height: 1.7; margin-top: ",[0,4],"; }\n.",[1],"player-dock { position: fixed; left: 0; right: 0; bottom: 0; z-index: 100; background: #faf9f6; border-top: ",[0,1]," solid rgba(24, 32, 29, 0.14); padding: ",[0,12]," ",[0,40]," calc(",[0,16]," + env(safe-area-inset-bottom)); }\n.",[1],"dock-main { display: flex; align-items: center; gap: ",[0,22],"; }\n.",[1],"dock-play { flex: none; min-width: ",[0,128],"; height: ",[0,76],"; border-radius: ",[0,8],"; background: #a83d31; color: #fff; font-size: ",[0,28],"; font-weight: 600; display: flex; align-items: center; justify-content: center; }\n.",[1],"dock-info { flex: 1; min-width: 0; }\n.",[1],"dock-title { font-size: ",[0,24],"; font-weight: 600; color: #27332e; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }\n.",[1],"seek-bar { width: 100%; margin: 0 ",[0,-12],"; }\n.",[1],"progress-row { display: flex; justify-content: space-between; color: #6b726d; font-size: ",[0,20],"; margin-top: ",[0,-8],"; }\n.",[1],"dock-settings { flex: none; padding: ",[0,12]," ",[0,6],"; color: #5f6760; font-size: ",[0,24],"; }\n.",[1],"dock-settings-open { color: #a83d31; }\n.",[1],"dock-panel { border-bottom: ",[0,1]," solid rgba(24, 32, 29, 0.1); padding: ",[0,6]," 0 ",[0,16],"; margin-bottom: ",[0,12],"; display: grid; gap: ",[0,14],"; }\n.",[1],"panel-row { display: flex; align-items: center; gap: ",[0,20],"; }\n.",[1],"panel-label { flex: none; width: ",[0,96],"; color: #6b726d; font-size: ",[0,24],"; }\n.",[1],"panel-chips { display: flex; gap: ",[0,12],"; flex-wrap: wrap; }\n.",[1],"panel-note { color: #a83d31; font-size: ",[0,22],"; line-height: 1.6; }\n.",[1],"chip { padding: ",[0,8]," ",[0,24],"; border-radius: ",[0,8],"; border: ",[0,1]," solid rgba(24, 32, 29, 0.22); color: #27332e; font-size: ",[0,24],"; }\n.",[1],"chip-active { background: #a83d31; border-color: #a83d31; color: #fff; }\n.",[1],"dock-error { color: #a83d31; font-size: ",[0,24],"; padding: ",[0,4]," 0 ",[0,10],"; }\n.",[1],"sources { border-top: ",[0,1]," solid rgba(24, 32, 29, 0.12); margin-top: ",[0,16],"; padding-top: ",[0,14],"; }\n.",[1],"sources-label { color: #6b726d; font-size: ",[0,22],"; font-weight: 600; }\n.",[1],"sources-item { color: #8a918c; font-size: ",[0,22],"; line-height: 1.6; margin-top: ",[0,6],"; overflow-wrap: anywhere; }\n",])( typeof __wxAppSuffixCode__ == "undefined"? undefined : __wxAppSuffixCode__ );