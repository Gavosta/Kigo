const { app, BrowserWindow, shell, ipcMain, nativeImage } = require('electron');
const path = require('path');
const http = require('http');
const https = require('https');
const fs = require('fs');

const APP_ID = 'com.kigo.app';
if (process.platform === 'win32') {
  app.setAppUserModelId(APP_ID);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}

let mainWindow = null;
let staticServer = null;

function resolveAppIconPath() {
  const candidates = [
    process.resourcesPath ? path.join(process.resourcesPath, 'icon.ico') : null,
    process.resourcesPath ? path.join(process.resourcesPath, 'kigo-icon.png') : null,
    path.join(__dirname, '..', 'dist', 'icon.ico'),
    path.join(__dirname, '..', 'public', 'icon.ico'),
    path.join(__dirname, '..', 'build', 'icon.ico'),
    path.join(__dirname, '..', 'dist', 'pwa-512x512.png'),
    path.join(__dirname, '..', 'public', 'pwa-512x512.png'),
    path.join(__dirname, '..', 'public', 'kigo-logo.png'),
  ].filter(Boolean);

  return candidates.find((p) => fs.existsSync(p)) || undefined;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

function startLocalStaticServer(distDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0].split('#')[0];
      const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
      let filePath = path.join(distDir, safePath === '/' ? 'index.html' : safePath);

      if (!filePath.startsWith(distDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distDir, 'index.html');
      }

      const ext = path.extname(filePath).toLowerCase();
      res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
      fs.createReadStream(filePath).pipe(res);
    });

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function createWindow() {
  const iconPath = resolveAppIconPath();
  const appIcon = iconPath ? nativeImage.createFromPath(iconPath) : undefined;
  const validIcon = appIcon && !appIcon.isEmpty() ? appIcon : iconPath;
  const distDir = path.join(__dirname, '..', 'dist');

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: 'Kigo - Apprentissage de Langues',
    backgroundColor: '#020617',
    icon: validIcon,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  // Allow Google / Firebase OAuth popups to open cleanly inside Electron,
  // while routing ordinary external links to the default Windows browser.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      const isOAuthPopup =
        parsed.hostname.includes('accounts.google.com') ||
        parsed.hostname.includes('firebaseapp.com') ||
        parsed.hostname.includes('googleapis.com');
      if (isOAuthPopup) {
        return {
          action: 'allow',
          overrideBrowserWindowOptions: {
            width: 520,
            height: 680,
            autoHideMenuBar: true,
            backgroundColor: '#ffffff',
            icon: validIcon,
            parent: mainWindow,
          },
        };
      }
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        void shell.openExternal(url);
      }
    } catch {
      // ignore invalid urls
    }
    return { action: 'deny' };
  });

  const devUrl = process.env.KIGO_DESKTOP_URL;
  if (devUrl) {
    await mainWindow.loadURL(devUrl);
  } else if (fs.existsSync(path.join(distDir, 'index.html'))) {
    const started = await startLocalStaticServer(distDir);
    staticServer = started.server;
    await mainWindow.loadURL(`http://127.0.0.1:${started.port}`);
  } else {
    const fallbackPort = process.env.PORT || '3000';
    await mainWindow.loadURL(`http://127.0.0.1:${fallbackPort}`);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.on('kigo-window-minimize', () => {
  mainWindow?.minimize();
});

ipcMain.on('kigo-window-toggle-maximize', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});

ipcMain.on('kigo-window-close', () => {
  mainWindow?.close();
});

const ALLOWED_UPDATE_HOSTS = [
  'github.com',
  'api.github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
];

function isAllowedUpdateUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_UPDATE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

function downloadFileWithRedirects(url, destPath, onProgress, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    if (!isAllowedUpdateUrl(url)) {
      return reject(new Error('URL de mise à jour non autorisée.'));
    }

    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'Kigo-Desktop-Updater',
          Accept: 'application/octet-stream, */*',
        },
      },
      (res) => {
        const status = res.statusCode || 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume();
          if (redirectsLeft <= 0) {
            return reject(new Error('Trop de redirections lors du téléchargement.'));
          }
          const nextUrl = new URL(res.headers.location, url).toString();
          downloadFileWithRedirects(nextUrl, destPath, onProgress, redirectsLeft - 1)
            .then(resolve)
            .catch(reject);
          return;
        }

        if (status !== 200) {
          res.resume();
          return reject(new Error(`Erreur de téléchargement (HTTP ${status}).`));
        }

        const totalBytes = Number(res.headers['content-length'] || 0);
        let receivedBytes = 0;
        const fileStream = fs.createWriteStream(destPath);

        res.on('data', (chunk) => {
          receivedBytes += chunk.length;
          if (totalBytes > 0) {
            const pct = Math.min(95, Math.max(5, Math.round((receivedBytes / totalBytes) * 95)));
            onProgress(pct, `Téléchargement en cours (${pct}%)…`);
          }
        });

        res.on('error', (err) => {
          fileStream.destroy();
          fs.unlink(destPath, () => {});
          reject(err);
        });

        fileStream.on('error', (err) => {
          res.destroy();
          fs.unlink(destPath, () => {});
          reject(err);
        });

        fileStream.on('finish', () => {
          fileStream.close(() => resolve(receivedBytes));
        });

        res.pipe(fileStream);
      }
    );

    req.setTimeout(60000, () => {
      req.destroy(new Error('Délai de téléchargement dépassé.'));
    });

    req.on('error', (err) => {
      fs.unlink(destPath, () => {});
      reject(err);
    });
  });
}

let isUpdating = false;

ipcMain.handle('kigo-app-update-install', async (event, payload) => {
  if (process.platform !== 'win32') {
    return { ok: false, message: 'Mise à jour automatique réservée à Windows.' };
  }
  if (isUpdating) {
    return { ok: false, message: 'Une mise à jour est déjà en cours.' };
  }

  const downloadUrl = String(payload?.url || '').trim();
  if (!isAllowedUpdateUrl(downloadUrl)) {
    return { ok: false, message: 'Lien de téléchargement Windows invalide ou non sécurisé.' };
  }

  const rawName = path.basename(String(payload?.fileName || '').trim());
  const safeName = rawName.toLowerCase().endsWith('.exe')
    ? rawName.replace(/[^a-zA-Z0-9._-]/g, '_')
    : `Kigo-update-${Date.now()}.exe`;

  const updateDir = path.join(app.getPath('temp'), 'kigo-updates');
  const destPath = path.join(updateDir, safeName);

  const sendProgress = (progress, status, message) => {
    try {
      if (!event.sender.isDestroyed()) {
        event.sender.send('kigo-app-update-progress', { progress, status, message });
      }
    } catch {
      // ignore if window already closed
    }
  };

  isUpdating = true;
  try {
    fs.mkdirSync(updateDir, { recursive: true });
    if (fs.existsSync(destPath)) {
      fs.unlinkSync(destPath);
    }

    sendProgress(5, 'downloading', 'Connexion au serveur de mise à jour…');
    const size = await downloadFileWithRedirects(downloadUrl, destPath, (pct, msg) => {
      sendProgress(pct, 'downloading', msg);
    });

    if (size < 100 * 1024) {
      fs.unlink(destPath, () => {});
      throw new Error("Le fichier téléchargé est incomplet.");
    }

    sendProgress(98, 'installing', "Lancement de l'installateur Windows…");
    const openError = await shell.openPath(destPath);
    if (openError) {
      throw new Error(`Impossible de lancer l'installateur : ${openError}`);
    }

    sendProgress(100, 'completed', "Installateur lancé — fermeture de Kigo pour appliquer la mise à jour…");
    setTimeout(() => {
      app.quit();
    }, 1200);

    return {
      ok: true,
      message: "Installateur Windows lancé. Kigo va se fermer pour terminer la mise à jour.",
    };
  } catch (err) {
    const message = err?.message || "Impossible d'installer la mise à jour Windows.";
    sendProgress(0, 'error', message);
    return { ok: false, message };
  } finally {
    isUpdating = false;
  }
});

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  void createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (staticServer) {
    staticServer.close();
    staticServer = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
