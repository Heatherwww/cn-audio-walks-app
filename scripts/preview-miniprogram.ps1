# Generates a WeChat mini program preview QR code image via the DevTools CLI.
param(
  [string]$Output = "C:\Users\heather.wang\Documents\cn rivers\miniprogram-preview-qr.png"
)
$ErrorActionPreference = "Stop"
$toolDir = "C:\Program Files (x86)\Tencent\微信web开发者工具"
$electron = Get-ChildItem -Path $toolDir -Filter *.exe |
  Where-Object { $_.Name -notin @("node.exe", "node-18.exe", "wxfilewatcher.exe", "wxfilewatcher_x64.exe", "notification_helper.exe", "wechatdevtools.exe") -and $_.Length -gt 50MB } |
  Select-Object -First 1
if (-not $electron) { throw "Electron executable not found in $toolDir" }
$cli = Join-Path $toolDir "resources\app.asar.unpacked\js\common\cli\index.js"
$bootstrap = 'const e=process.argv[1],a=process.argv.slice(2).filter(function(x){return x!==''--electron''});if(!process.env.cwd)process.env.cwd=process.cwd();process.argv=[process.execPath,''--ms-enable-electron-run-as-node'',e,''--electron''].concat(a);require(e)'
$env:ELECTRON_RUN_AS_NODE = "1"
& $electron.FullName -e $bootstrap $cli preview --project "C:\Users\heather.wang\Documents\cn rivers\miniprogram" --qr-output image --qr-file $Output
