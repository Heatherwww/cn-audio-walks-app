@echo off
cd /d "%~dp0"
python -X utf8 k3-controller.py --launch
if errorlevel 1 pause
