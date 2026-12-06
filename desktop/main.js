// Mutuelle ENSPY pour Windows : la version web de l'application (export Expo),
// servie depuis le dossier du programme dans une fenêtre Electron.
const { app, BrowserWindow, net, protocol, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const RACINE = path.join(__dirname, 'app');

// Schéma interne « app:// » : l'application se comporte comme sur un site (historique de
// navigation, polices, appels au back-end) sans aucun serveur à lancer.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
]);

function creerFenetre() {
  const fenetre = new BrowserWindow({
    width: 430,
    height: 880,
    minWidth: 360,
    minHeight: 600,
    title: 'Mutuelle ENSPY v2',
    backgroundColor: '#F5F4F2',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icone.png'),
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  fenetre.loadURL('app://mutuelle/');
  // Les liens externes s'ouvrent dans le navigateur, pas dans la fenêtre de l'application.
  fenetre.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [fenetre] = BrowserWindow.getAllWindows();
    if (fenetre) {
      if (fenetre.isMinimized()) fenetre.restore();
      fenetre.focus();
    }
  });

  app.whenReady().then(() => {
    protocol.handle('app', (requete) => {
      const { pathname } = new URL(requete.url);
      let fichier = path.normalize(path.join(RACINE, decodeURIComponent(pathname)));
      if (!fichier.startsWith(RACINE)) {
        return new Response('Accès refusé', { status: 403 });
      }
      // Les routes de l'application (/accueil, /compte…) renvoient la page unique.
      if (!fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) {
        fichier = path.join(RACINE, 'index.html');
      }
      return net.fetch(pathToFileURL(fichier).toString());
    });
    creerFenetre();
  });

  app.on('window-all-closed', () => app.quit());
}
