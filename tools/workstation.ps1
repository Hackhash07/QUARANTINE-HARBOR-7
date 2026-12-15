param(
    [ValidateSet('Inspect','Build','Stream')] [string]$Mode = 'Inspect',
    [string]$Engine = 'C:\Program Files\Epic Games\UE_5.8'
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path $PSScriptRoot -Parent
$Project = Join-Path $Root 'Harbor7.uproject'
$Output = Join-Path $Root 'Saved\CloudBuild'
$Batch = Join-Path $Engine 'Engine\Build\BatchFiles'
if ($Mode -eq 'Inspect') {
    Get-CimInstance Win32_ComputerSystem | Select-Object TotalPhysicalMemory, NumberOfLogicalProcessors
    Get-PSDrive -PSProvider FileSystem | Select-Object Name, Free, Used
    Get-CimInstance Win32_VideoController | Select-Object Name, DriverVersion
    if (Get-Command nvidia-smi -ErrorAction SilentlyContinue) {
        nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv
    }
    Write-Output "Engine build scripts available: $(Test-Path (Join-Path $Batch 'RunUAT.bat'))"
    return
}
if ($Mode -eq 'Build') {
    & (Join-Path $Batch 'Build.bat') Harbor7Editor Win64 Development "-Project=$Project" -WaitMutex
    if ($LASTEXITCODE -ne 0) { throw "Editor build failed ($LASTEXITCODE)" }
    & (Join-Path $Batch 'RunUAT.bat') BuildCookRun "-project=$Project" -platform=Win64 -clientconfig=Development -map=/Engine/Maps/Entry -build -cook -stage -pak -archive "-archivedirectory=$Output" -unattended -utf8output
    if ($LASTEXITCODE -ne 0) { throw "Packaging failed ($LASTEXITCODE)" }
    return
}
$Game = Join-Path $Output 'Windows\Harbor7.exe'
if (!(Test-Path $Game)) { throw 'Build the Windows package first.' }
if (!(Test-NetConnection 127.0.0.1 -Port 8888 -InformationLevel Quiet)) {
    throw 'Start the matching Epic signalling server on this workstation first.'
}
& $Game '-PixelStreamingURL=ws://127.0.0.1:8888' -RenderOffscreen -AudioMixer -ForceRes -ResX=1920 -ResY=1080 -log
