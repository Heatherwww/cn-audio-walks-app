@echo off
chcp 65001 >nul
call "C:\Program Files (x86)\Tencent\微信web开发者工具\cli.bat" auto --project "C:\Users\heather.wang\Documents\cn rivers\miniprogram" --auto-port 9420
exit /b %ERRORLEVEL%
