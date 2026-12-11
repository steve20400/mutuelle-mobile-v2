# =============================================================================
# Installation complète de l'application mobile Mutuelle (Windows)
# =============================================================================
# Double-cliquer sur installer.bat, ou dans PowerShell :
#     .\scripts\installer.ps1                  installe puis démarre Expo
#     .\scripts\installer.ps1 -SansDemarrage   installe seulement
# Mêmes étapes que installer.sh : Node.js vérifié, npm ci, .env préparé, back-end
# local détecté (sinon serveur en ligne), port Expo libre, démarrage d'Expo.
param(
    [switch]$SansDemarrage,
    [switch]$Aide
)
$ErrorActionPreference = 'Stop'
if ($Aide) { Get-Content $PSCommandPath -TotalCount 8 | ForEach-Object { $_ -replace '^# ?', '' }; exit 0 }

$Racine = Split-Path -Parent (Split-Path -Parent $PSCommandPath)
Set-Location $Racine

function Etape([string]$texte)  { Write-Host ""; Write-Host "==> $texte" -ForegroundColor Cyan }
function Info([string]$texte)   { Write-Host "    $texte" }
function Alerte([string]$texte) { Write-Host "    ATTENTION : $texte" -ForegroundColor Yellow }
function Echec([string]$texte)  { Write-Host "ERREUR : $texte" -ForegroundColor Red; exit 1 }

function Lire-Variable([string]$nom) {
    $ligne = Get-Content .env -ErrorAction SilentlyContinue | Where-Object { $_ -match "^$nom=" } | Select-Object -Last 1
    if ($ligne) { return $ligne.Substring($nom.Length + 1) } else { return '' }
}
function Ecrire-Variable([string]$nom, [string]$valeur) {
    $lignes = @(Get-Content .env)
    $trouve = $false
    $lignes = $lignes | ForEach-Object { if ($_ -match "^$nom=") { $trouve = $true; "$nom=$valeur" } else { $_ } }
    if (-not $trouve) { $lignes += "$nom=$valeur" }
    [System.IO.File]::WriteAllLines((Join-Path $Racine '.env'), [string[]]$lignes, (New-Object System.Text.UTF8Encoding $false))
}
function Test-PortLibre([int]$port) {
    $ecoute = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $port)
    try { $ecoute.Start(); $ecoute.Stop(); return $true } catch { return $false }
}

# =============================================================================
Etape '1/6 Vérification de Node.js'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Echec "Node.js n'est pas installé : https://nodejs.org (version LTS 20 ou 22)." }
$versionNode = [version](node -p 'process.versions.node')
if ($versionNode -lt [version]'20.19.0') { Echec "Node.js $versionNode est trop ancien : Expo SDK 54 demande la version 20.19 ou plus récente." }
Info "Node.js $versionNode, npm $(npm -v)"

# =============================================================================
Etape '2/6 Dépendances (npm ci, d''après package-lock.json)'
npm ci --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { Echec 'npm ci a échoué (message ci-dessus)' }

# =============================================================================
Etape '3/6 Fichier de configuration .env'
if (-not (Test-Path .env)) { Copy-Item .env.example .env; Info '.env créé à partir de .env.example' }
else { Info '.env existant conservé' }

# =============================================================================
Etape '4/6 Serveur utilisé par l''application'
$portsApi = (Lire-Variable 'API_PORTS').Split(',') | ForEach-Object { $_.Trim() } | Where-Object { $_ }
$portLocal = $null
foreach ($port in $portsApi) {
    try {
        $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 "http://localhost:$port/api/hello"
        if ($r.StatusCode -eq 200) { $portLocal = $port; break }
    } catch { }
}
if ($portLocal) {
    $ip = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
           Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.InterfaceAlias -notmatch 'vEthernet|WSL|Docker' } |
           Select-Object -First 1).IPAddress
    if (-not $ip) { Echec 'back-end local trouvé, mais adresse réseau de ce PC introuvable' }
    $adresses = ($portsApi | ForEach-Object { "http://${ip}:$_" }) -join ','
    Ecrire-Variable 'EXPO_PUBLIC_API_URLS' $adresses
    Info "back-end local détecté sur le port $portLocal : l'application utilisera $adresses"
} else {
    Info "aucun back-end local : l'application utilisera $(Lire-Variable 'EXPO_PUBLIC_API_URLS')"
    Info '(pour un back-end local : lancer d''abord scripts\installer.bat du dépôt back-end, puis relancer ce script)'
}

# =============================================================================
Etape '5/6 Port du serveur Expo'
$portExpo = $null
foreach ($port in ((Lire-Variable 'EXPO_PORTS').Split(',') | ForEach-Object { $_.Trim() } | Where-Object { $_ })) {
    if (Test-PortLibre ([int]$port)) { $portExpo = $port; break }
    Alerte "port $port occupé, essai du suivant"
}
if (-not $portExpo) { Echec "aucun port libre parmi $(Lire-Variable 'EXPO_PORTS') : complétez EXPO_PORTS dans .env" }
Ecrire-Variable 'EXPO_PORT' $portExpo
Info "port $portExpo"

# =============================================================================
if ($SansDemarrage) {
    Etape '6/6 Installation terminée'
    Info "Démarrer plus tard : npx expo start --port $portExpo"
    exit 0
}
Etape '6/6 Démarrage d''Expo (Ctrl+C pour arrêter)'
Info 'Scanner le QR code avec Expo Go ; téléphone et PC sur le même Wi-Fi.'
npx expo start --port $portExpo
