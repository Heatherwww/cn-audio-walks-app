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
setCssToHead([".",[1],"city-grid { display: grid; grid-template-columns: 1fr 1fr; gap: ",[0,16],"; padding: 0 ",[0,40]," ",[0,60],"; }\n.",[1],"city-tile { display: grid; gap: ",[0,8],"; min-width: 0; }\n.",[1],"city-name { font-family: \x22Songti SC\x22, \x22Noto Serif SC\x22, serif; font-size: ",[0,38],"; font-weight: 600; overflow-wrap: anywhere; }\n.",[1],"city-meta { color: #5f6760; font-size: ",[0,24],"; }\n.",[1],"city-stats { color: #6b726d; font-size: ",[0,22],"; }\n.",[1],"search-wrap { position: relative; margin: ",[0,8]," ",[0,40]," ",[0,24],"; }\n.",[1],"search-input { background: #ffffff; border: ",[0,1]," solid rgba(24, 32, 29, 0.14); border-radius: ",[0,8],"; padding: ",[0,16]," ",[0,70]," ",[0,16]," ",[0,32],"; font-size: ",[0,28],"; }\n.",[1],"search-clear { position: absolute; right: ",[0,24],"; top: 50%; transform: translateY(-50%); font-size: ",[0,40],"; color: rgba(24, 32, 29, 0.4); padding: 0 ",[0,12],"; }\n.",[1],"search-route { margin: 0 ",[0,40]," ",[0,20],"; display: grid; gap: ",[0,6],"; }\n.",[1],"search-route-top { display: flex; justify-content: space-between; align-items: center; }\n.",[1],"search-route-title { font-size: ",[0,30],"; font-weight: 600; }\n.",[1],"search-route-city { font-size: ",[0,22],"; color: #6b726d; }\n.",[1],"search-route-theme { font-size: ",[0,24],"; color: #3f4743; }\n.",[1],"search-route-path { font-size: ",[0,22],"; color: rgba(24, 32, 29, 0.55); }\n.",[1],"search-empty { padding: ",[0,60]," ",[0,40],"; text-align: center; color: rgba(24, 32, 29, 0.55); font-size: ",[0,26],"; }\n",])( typeof __wxAppSuffixCode__ == "undefined"? undefined : __wxAppSuffixCode__ );