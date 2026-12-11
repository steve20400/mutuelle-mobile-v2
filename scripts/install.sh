#!/usr/bin/env bash
# =============================================================================
# Installation complète de l'application mobile Mutuelle (Linux, macOS)
# =============================================================================
#     ./scripts/install.sh              installe puis démarre Expo
#     ./scripts/install.sh --no-start   installe seulement (CI, préparation)
#     ./scripts/install.sh --docker     sans Node.js : Expo tourne dans Docker
#     ./scripts/install.sh --help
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

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

step() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
info() { printf '    %s\n' "$*"; }
warn() { printf '\033[1;33m    ATTENTION : %s\033[0m\n' "$*"; }
fail() { printf '\033[1;31mERREUR : %s\033[0m\n' "$*" >&2; exit 1; }

START=1
DOCKER=0
for arg in "$@"; do
  case "$arg" in
    --no-start) START=0 ;;
    --docker) DOCKER=1 ;;
    -h|--help) sed -n '2,19p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) fail "option inconnue : $arg (voir --help)" ;;
  esac
done

read_var() { grep -E "^$1=" .env 2>/dev/null | tail -1 | cut -d= -f2- || true; }
write_var() {
  if grep -qE "^$1=" .env; then
    local tmp_file; tmp_file="$(mktemp)"
    awk -v key="$1" -v value="$2" 'BEGIN{FS=OFS="="} $1==key{print key "=" value; next} {print}' .env > "$tmp_file"
    cat "$tmp_file" > .env && rm -f "$tmp_file"
  else
    printf '%s=%s\n' "$1" "$2" >> .env
  fi
}
port_in_use() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }
host_ip() { (hostname -I 2>/dev/null || ipconfig getifaddr en0 2>/dev/null || true) | awk '{print $1}'; }

# =============================================================================
if [ "$DOCKER" = 1 ]; then
  step "1/6 Vérification de Docker (Node.js non nécessaire)"
  command -v docker >/dev/null 2>&1 || fail "Docker n'est pas installé : https://docs.docker.com/get-docker/"
  docker info >/dev/null 2>&1 || fail "Docker ne répond pas : démarrez-le, puis relancez."
  info "$(docker --version)"
  step "2/6 Dépendances : installées dans l'image Docker (npm ci), au démarrage"
else
  step "1/6 Vérification de Node.js"
  command -v node >/dev/null 2>&1 || fail "Node.js n'est pas installé : https://nodejs.org (version LTS 20 ou 22)."
  command -v npm >/dev/null 2>&1 || fail "npm est absent : réinstallez Node.js depuis https://nodejs.org."
  node_version="$(node -p 'process.versions.node')"
  node_major="${node_version%%.*}"; node_minor="$(echo "$node_version" | cut -d. -f2)"
  if [ "$node_major" -lt 20 ] || { [ "$node_major" -eq 20 ] && [ "$node_minor" -lt 19 ]; }; then
    fail "Node.js $node_version est trop ancien : Expo SDK 54 demande la version 20.19 ou plus récente."
  fi
  info "Node.js $node_version, npm $(npm -v)"

  step "2/6 Dépendances (npm ci, d'après package-lock.json)"
  npm ci --no-audit --no-fund
  info "$(npm ls --depth=0 2>/dev/null | tail -n +2 | wc -l | tr -d ' ') dépendances directes installées"
fi

# =============================================================================
step "3/6 Fichier de configuration .env"
if [ ! -f .env ]; then
  cp .env.example .env
  info ".env créé à partir de .env.example"
else
  info ".env existant conservé"
fi

# =============================================================================
step "4/6 Serveur utilisé par l'application"
api_ports="$(read_var API_PORTS)"
local_port=""
for port in ${api_ports//,/ }; do
  if curl -fs -o /dev/null --max-time 3 "http://localhost:$port/api/hello" 2>/dev/null; then
    local_port="$port"; break
  fi
done
if [ -n "$local_port" ]; then
  lan_ip="$(host_ip)"
  [ -n "$lan_ip" ] || fail "back-end local trouvé, mais adresse réseau de ce PC introuvable"
  urls=""
  for port in ${api_ports//,/ }; do urls="${urls:+$urls,}http://$lan_ip:$port"; done
  write_var EXPO_PUBLIC_API_URLS "$urls"
  info "back-end local détecté sur le port $local_port : l'application utilisera $urls"
else
  info "aucun back-end local : l'application utilisera $(read_var EXPO_PUBLIC_API_URLS)"
  info "(pour un back-end local : lancer d'abord scripts/install.sh du dépôt back-end, puis relancer ce script)"
fi

# =============================================================================
step "5/6 Port du serveur Expo"
expo_port=""
for port in $(read_var EXPO_PORTS | tr ',' ' '); do
  if ! port_in_use "$port"; then expo_port="$port"; break; fi
  warn "port $port occupé, essai du suivant"
done
[ -n "$expo_port" ] || fail "aucun port libre parmi $(read_var EXPO_PORTS) : complétez EXPO_PORTS dans .env"
write_var EXPO_PORT "$expo_port"
info "port $expo_port"

# =============================================================================
if [ "$DOCKER" = 1 ]; then
  write_var HOST_IP "$(host_ip)"
  if [ "$START" = 0 ]; then
    step "6/6 Construction de l'image (démarrage différé)"
    docker compose build
    exit 0
  fi
  step "6/6 Démarrage d'Expo dans Docker (Ctrl+C pour arrêter)"
  info "Scanner le QR code avec Expo Go ; téléphone et PC sur le même Wi-Fi."
  exec docker compose up --build
fi
if [ "$START" = 0 ]; then
  step "6/6 Installation terminée"
  info "Démarrer plus tard : npx expo start --port $expo_port"
  exit 0
fi
step "6/6 Démarrage d'Expo (Ctrl+C pour arrêter)"
info "Scanner le QR code avec Expo Go ; téléphone et PC sur le même Wi-Fi."
exec npx expo start --port "$expo_port"
