#!/usr/bin/env bash
# =============================================================================
# Installation complète de l'application mobile Mutuelle (Linux, macOS)
# =============================================================================
#     ./scripts/installer.sh                    installe puis démarre Expo
#     ./scripts/installer.sh --sans-demarrage   installe seulement (CI, préparation)
#     ./scripts/installer.sh --docker           sans Node.js : Expo tourne dans Docker
#     ./scripts/installer.sh --aide
#
# Étapes :
#   1. vérifie Node.js (20.19 ou plus récent) et npm ;
#   2. installe les dépendances exactes de package-lock.json (npm ci) ; elles ne sont
#      jamais stockées dans le dépôt ;
#   3. crée .env à partir de .env.example s'il n'existe pas ;
#   4. cherche un back-end local sur les ports API_PORTS : s'il répond, l'application
#      est reliée à ce PC (adresse réseau, tous les ports de la liste) ; sinon elle
#      garde le serveur en ligne ;
#   5. choisit le premier port libre de EXPO_PORTS pour le serveur Expo ;
#   6. démarre Expo : scanner le QR code avec Expo Go (même Wi-Fi que ce PC).
set -euo pipefail

RACINE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$RACINE"

etape()  { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
info()   { printf '    %s\n' "$*"; }
alerte() { printf '\033[1;33m    ATTENTION : %s\033[0m\n' "$*"; }
echec()  { printf '\033[1;31mERREUR : %s\033[0m\n' "$*" >&2; exit 1; }

DEMARRER=1
DOCKER=0
for argument in "$@"; do
  case "$argument" in
    --sans-demarrage) DEMARRER=0 ;;
    --docker) DOCKER=1 ;;
    --aide|-h|--help) sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echec "option inconnue : $argument (voir --aide)" ;;
  esac
done

lire_variable() { grep -E "^$1=" .env 2>/dev/null | tail -1 | cut -d= -f2- || true; }
ecrire_variable() {
  if grep -qE "^$1=" .env; then
    local temporaire; temporaire="$(mktemp)"
    awk -v nom="$1" -v valeur="$2" 'BEGIN{FS=OFS="="} $1==nom{print nom "=" valeur; next} {print}' .env > "$temporaire"
    cat "$temporaire" > .env && rm -f "$temporaire"
  else
    printf '%s=%s\n' "$1" "$2" >> .env
  fi
}
port_occupe() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }
ip_du_pc() { (hostname -I 2>/dev/null || ipconfig getifaddr en0 2>/dev/null || true) | awk '{print $1}'; }

# =============================================================================
if [ "$DOCKER" = 1 ]; then
  etape "1/6 Vérification de Docker (Node.js non nécessaire)"
  command -v docker >/dev/null 2>&1 || echec "Docker n'est pas installé : https://docs.docker.com/get-docker/"
  docker info >/dev/null 2>&1 || echec "Docker ne répond pas : démarrez-le, puis relancez."
  info "$(docker --version)"
  etape "2/6 Dépendances : installées dans l'image Docker (npm ci), au démarrage"
else
etape "1/6 Vérification de Node.js"
command -v node >/dev/null 2>&1 || echec "Node.js n'est pas installé : https://nodejs.org (version LTS 20 ou 22)."
command -v npm >/dev/null 2>&1 || echec "npm est absent : réinstallez Node.js depuis https://nodejs.org."
version_node="$(node -p 'process.versions.node')"
majeure="${version_node%%.*}"; mineure="$(echo "$version_node" | cut -d. -f2)"
if [ "$majeure" -lt 20 ] || { [ "$majeure" -eq 20 ] && [ "$mineure" -lt 19 ]; }; then
  echec "Node.js $version_node est trop ancien : Expo SDK 54 demande la version 20.19 ou plus récente."
fi
info "Node.js $version_node, npm $(npm -v)"

# =============================================================================
etape "2/6 Dépendances (npm ci, d'après package-lock.json)"
npm ci --no-audit --no-fund
info "$(npm ls --depth=0 2>/dev/null | tail -n +2 | wc -l | tr -d ' ') dépendances directes installées"
fi

# =============================================================================
etape "3/6 Fichier de configuration .env"
if [ ! -f .env ]; then
  cp .env.example .env
  info ".env créé à partir de .env.example"
else
  info ".env existant conservé"
fi

# =============================================================================
etape "4/6 Serveur utilisé par l'application"
ports_api="$(lire_variable API_PORTS)"
port_local=""
for port in ${ports_api//,/ }; do
  if curl -fs -o /dev/null --max-time 3 "http://localhost:$port/api/hello" 2>/dev/null; then
    port_local="$port"; break
  fi
done
if [ -n "$port_local" ]; then
  ip_reseau="$(ip_du_pc)"
  [ -n "$ip_reseau" ] || echec "back-end local trouvé, mais adresse réseau de ce PC introuvable"
  adresses=""
  for port in ${ports_api//,/ }; do adresses="${adresses:+$adresses,}http://$ip_reseau:$port"; done
  ecrire_variable EXPO_PUBLIC_API_URLS "$adresses"
  info "back-end local détecté sur le port $port_local : l'application utilisera $adresses"
else
  info "aucun back-end local : l'application utilisera $(lire_variable EXPO_PUBLIC_API_URLS)"
  info "(pour un back-end local : lancer d'abord scripts/installer.sh du dépôt back-end, puis relancer ce script)"
fi

# =============================================================================
etape "5/6 Port du serveur Expo"
port_expo=""
for port in $(lire_variable EXPO_PORTS | tr ',' ' '); do
  if ! port_occupe "$port"; then port_expo="$port"; break; fi
  alerte "port $port occupé, essai du suivant"
done
[ -n "$port_expo" ] || echec "aucun port libre parmi $(lire_variable EXPO_PORTS) : complétez EXPO_PORTS dans .env"
ecrire_variable EXPO_PORT "$port_expo"
info "port $port_expo"

# =============================================================================
if [ "$DOCKER" = 1 ]; then
  ecrire_variable ADRESSE_IP_PC "$(ip_du_pc)"
  if [ "$DEMARRER" = 0 ]; then
    etape "6/6 Construction de l'image (démarrage différé)"
    docker compose build
    exit 0
  fi
  etape "6/6 Démarrage d'Expo dans Docker (Ctrl+C pour arrêter)"
  info "Scanner le QR code avec Expo Go ; téléphone et PC sur le même Wi-Fi."
  exec docker compose up --build
fi
if [ "$DEMARRER" = 0 ]; then
  etape "6/6 Installation terminée"
  info "Démarrer plus tard : npx expo start --port $port_expo"
  exit 0
fi
etape "6/6 Démarrage d'Expo (Ctrl+C pour arrêter)"
info "Scanner le QR code avec Expo Go ; téléphone et PC sur le même Wi-Fi."
exec npx expo start --port "$port_expo"
