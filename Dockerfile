# =============================================================================
# Serveur de développement Expo (Metro) en conteneur
# =============================================================================
# Permet de développer l'application sans installer Node.js sur la machine : le
# téléphone (Expo Go) se connecte au PC, qui relaie vers le conteneur.
# Lancement : docker compose up (réglages lus dans .env, voir README).
# Les versions livrées (APK, Windows) sont construites par GitHub Actions, pas ici.
FROM node:20.19-slim

WORKDIR /app
ENV EXPO_NO_TELEMETRY=1

# Dépendances exactes de package-lock.json, installées dans l'image
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

EXPOSE 8081
# --lan : adresse annoncée au téléphone = REACT_NATIVE_PACKAGER_HOSTNAME (IP du PC)
CMD ["sh", "-c", "npx expo start --lan --port ${EXPO_PORT:-8081}"]
