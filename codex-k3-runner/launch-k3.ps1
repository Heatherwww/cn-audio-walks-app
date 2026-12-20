param(
    [Parameter(Mandatory = $true)][string]$Phase,
    [string]$Session = ""
)

$taskDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$workDir = 'C:\Users\heather.wang\Documents\cn rivers'
$runner  = Join-Path $taskDir 'run-k3.py'

$argList = @($runner, $Phase)
if ($Session -ne "") { $argList += @('--session', $Session) }

$proc = Start-Process python -ArgumentList $argList `
    -WorkingDirectory $workDir -WindowStyle Hidden `
    -RedirectStandardOutput (Join-Path $taskDir "$Phase-launch.log") `
    -RedirectStandardError  (Join-Path $taskDir "$Phase-launch-error.log") `
    -PassThru

$proc.Id | Set-Content -LiteralPath (Join-Path $taskDir "$Phase-launch.pid")
Write-Output "K3 runner PID $($proc.Id)"
