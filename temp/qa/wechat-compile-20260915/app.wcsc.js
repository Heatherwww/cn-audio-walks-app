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
setCssToHead(["body { background: #faf9f6; color: #1d2420; font-family: \x22PingFang SC\x22, \x22Noto Sans SC\x22, sans-serif; font-size: ",[0,30],"; line-height: 1.65; }\n.",[1],"brand { display: flex; align-items: center; gap: ",[0,18],"; padding: ",[0,34]," ",[0,40]," ",[0,12],"; }\n.",[1],"brand-title { font-family: \x22Songti SC\x22, \x22Noto Serif SC\x22, serif; font-size: ",[0,44],"; font-weight: 600; letter-spacing: ",[0,2],"; }\n.",[1],"brand-sub { color: #5f6760; font-size: ",[0,24],"; }\n.",[1],"section-label { color: #6b726d; font-size: ",[0,24],"; font-weight: 600; padding: ",[0,24]," ",[0,40]," ",[0,12],"; }\n.",[1],"card { background: #ffffff; border: ",[0,1]," solid rgba(24, 32, 29, 0.1); border-radius: ",[0,10],"; padding: ",[0,26],"; }\n.",[1],"btn-primary { display: flex; align-items: center; justify-content: center; min-height: ",[0,84],"; border-radius: ",[0,8],"; background: #a83d31; color: #fff; font-weight: 600; font-family: \x22PingFang SC\x22, \x22Noto Sans SC\x22, sans-serif; }\n.",[1],"btn-ghost { display: flex; align-items: center; justify-content: center; min-height: ",[0,76],"; border-radius: ",[0,8],"; border: ",[0,1]," solid rgba(24, 32, 29, 0.22); color: #27332e; background: transparent; font-weight: 600; font-family: \x22PingFang SC\x22, \x22Noto Sans SC\x22, sans-serif; }\n",])( typeof __wxAppSuffixCode__ == "undefined"? undefined : __wxAppSuffixCode__ );