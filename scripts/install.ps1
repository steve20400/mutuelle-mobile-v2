# =============================================================================
# Installation complète de l'application mobile Mutuelle (Windows)
# =============================================================================
# Double-cliquer sur install.bat, ou dans PowerShell :
#     .\scripts\install.ps1                  installe puis démarre Expo
#     .\scripts\install.ps1 -NoStart         installe seulement
# Mêmes étapes que install.sh : Node.js vérifié, npm ci, .env préparé, back-end
# local détecté (sinon serveur en ligne), port Expo libre, démarrage d'Expo.
param(
    [switch]$NoStart,
    [switch]$Help
)
$ErrorActionPreference = 'Stop'
if ($Help) { Get-Content $PSCommandPath -TotalCount 8 | ForEach-Object { $_ -replace '^# ?', '' }; exit 0 }

$RootDir = Split-Path -Parent (Split-Path -Parent $PSCommandPath)
Set-Location $RootDir

function Write-Step([string]$text)  { Write-Host ""; Write-Host "==> $text" -ForegroundColor Cyan }
function Write-Info([string]$text)   { Write-Host "    $text" }
function Write-Warn([string]$text) { Write-Host "    ATTENTION : $text" -ForegroundColor Yellow }
function Stop-Install([string]$text)  { Write-Host "ERREUR : $text" -ForegroundColor Red; exit 1 }

function Get-EnvVar([string]$name) {
    $line = Get-Content .env -ErrorAction SilentlyContinue | Where-Object { $_ -match "^$name=" } | Select-Object -Last 1
    if ($line) { return $line.Substring($name.Length + 1) } else { return '' }
}
function Set-EnvVar([string]$name, [string]$value) {
    $lines = @(Get-Content .env)
    $found = $false
    $lines = $lines | ForEach-Object { if ($_ -match "^$name=") { $found = $true; "$name=$value" } else { $_ } }
    if (-not $found) { $lines += "$name=$value" }
    [System.IO.File]::WriteAllLines((Join-Path $RootDir '.env'), [string[]]$lines, (New-Object System.Text.UTF8Encoding $false))
}
function Test-PortFree([int]$port) {
    $listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $port)
    try { $listener.Start(); $listener.Stop(); return $true } catch { return $false }
}

# =============================================================================
Write-Step '1/6 Vérification de Node.js'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Stop-Install "Node.js n'est pas installé : https://nodejs.org (version LTS 20 ou 22)." }
$nodeVersion = [version](node -p 'process.versions.node')
if ($nodeVersion -lt [version]'20.19.0') { Stop-Install "Node.js $nodeVersion est trop ancien : Expo SDK 54 demande la version 20.19 ou plus récente." }
Write-Info "Node.js $nodeVersion, npm $(npm -v)"

# =============================================================================
Write-Step '2/6 Dépendances (npm ci, d''après package-lock.json)'
npm ci --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { Stop-Install 'npm ci a échoué (message ci-dessus)' }

# =============================================================================
Write-Step '3/6 Fichier de configuration .env'
if (-not (Test-Path .env)) { Copy-Item .env.example .env; Write-Info '.env créé à partir de .env.example' }
else { Write-Info '.env existant conservé' }

# =============================================================================
Write-Step '4/6 Serveur utilisé par l''application'
$apiPorts = (Get-EnvVar 'API_PORTS').Split(',') | ForEach-Object { $_.Trim() } | Where-Object { $_ }
$localPort = $null
foreach ($port in $apiPorts) {
    try {
        $response = Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 "http://localhost:$port/api/hello"
        if ($response.StatusCode -eq 200) { $localPort = $port; break }
    } catch { }
}
if ($localPort) {
    $ip = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
           Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.InterfaceAlias -notmatch 'vEthernet|WSL|Docker' } |
           Select-Object -First 1).IPAddress
    if (-not $ip) { Stop-Install 'back-end local trouvé, mais adresse réseau de ce PC introuvable' }
    $urls = ($apiPorts | ForEach-Object { "http://${ip}:$_" }) -join ','
    Set-EnvVar 'EXPO_PUBLIC_API_URLS' $urls
    Write-Info "back-end local détecté sur le port $localPort : l'application utilisera $urls"
} else {
    Write-Info "aucun back-end local : l'application utilisera $(Get-EnvVar 'EXPO_PUBLIC_API_URLS')"
    Write-Info '(pour un back-end local : lancer d''abord scripts\install.bat du dépôt back-end, puis relancer ce script)'
}

# =============================================================================
Write-Step '5/6 Port du serveur Expo'
$expoPort = $null
foreach ($port in ((Get-EnvVar 'EXPO_PORTS').Split(',') | ForEach-Object { $_.Trim() } | Where-Object { $_ })) {
    if (Test-PortFree ([int]$port)) { $expoPort = $port; break }
    Write-Warn "port $port occupé, essai du suivant"
}
if (-not $expoPort) { Stop-Install "aucun port libre parmi $(Get-EnvVar 'EXPO_PORTS') : complétez EXPO_PORTS dans .env" }
Set-EnvVar 'EXPO_PORT' $expoPort
Write-Info "port $expoPort"

# =============================================================================
if ($NoStart) {
    Write-Step '6/6 Installation terminée'
    Write-Info "Démarrer plus tard : npx expo start --port $expoPort"
    exit 0
}
Write-Step '6/6 Démarrage d''Expo (Ctrl+C pour arrêter)'
Write-Info 'Scanner le QR code avec Expo Go ; téléphone et PC sur le même Wi-Fi.'
npx expo start --port $expoPort
