import { BrowserWindow, app, ipcMain, session } from 'electron';
import path from 'node:path';
import type { BackendConnectionStatus } from '@ostencio/shared';
import { BackendManager, resolveBackendDir } from './backendManager';
import { buildContentSecurityPolicy, isAllowedNavigationUrl } from './security';

const DEV_SERVER_URL = process.env['OSTENCIO_DEV_SERVER_URL'] ?? null;
const IS_DEV = Boolean(DEV_SERVER_URL);
const DESKTOP_ROOT = path.resolve(__dirname, '..', '..');

let mainWindow: BrowserWindow | null = null;
let backendManager: BackendManager | null = null;
let isQuitting = false;
let shutdownPromise: Promise<void> | null = null;

function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1100,
    height: 720,
    minWidth: 800,
    minHeight: 560,
    title: 'OSTENCIO',
    backgroundColor: '#111214',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'index.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      spellcheck: false,
    },
  });

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  win.webContents.on('will-navigate', (event, targetUrl) => {
    if (!isAllowedNavigationUrl(targetUrl, DEV_SERVER_URL)) {
      event.preventDefault();
    }
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  win.on('closed', () => {
    mainWindow = null;
  });

  if (DEV_SERVER_URL) {
    void win.loadURL(DEV_SERVER_URL);
  } else {
    void win.loadFile(path.join(DESKTOP_ROOT, 'dist', 'index.html'));
  }

  return win;
}

function registerCsp(): void {
  const csp = buildContentSecurityPolicy(IS_DEV);
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [csp],
      },
    });
  });
}

function broadcastBackendStatus(status: BackendConnectionStatus): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('ostencio:backend-status', status);
  }
}

function registerIpcHandlers(manager: BackendManager): void {
  ipcMain.handle('ostencio:get-app-version', () => app.getVersion());
  ipcMain.handle('ostencio:get-backend-status', () => manager.getStatus());
  ipcMain.handle('ostencio:check-health', () => manager.checkHealth());
  ipcMain.handle('ostencio:retry-backend', () => manager.start());
}

async function shutdownCleanly(): Promise<void> {
  if (!shutdownPromise) {
    shutdownPromise = (async () => {
      if (backendManager) {
        await backendManager.stop();
      }
    })();
  }
  await shutdownPromise;
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) {
      return;
    }
    if (mainWindow.isMinimized()) {
      mainWindow.restore();
    }
    mainWindow.focus();
  });

  app.on('before-quit', (event) => {
    if (isQuitting) {
      return;
    }
    event.preventDefault();
    isQuitting = true;
    void shutdownCleanly().finally(() => {
      app.quit();
    });
  });

  app.on('window-all-closed', () => {
    app.quit();
  });

  void app.whenReady().then(() => {
    registerCsp();

    const manager = new BackendManager(resolveBackendDir(DESKTOP_ROOT));
    backendManager = manager;
    manager.subscribe(broadcastBackendStatus);

    registerIpcHandlers(manager);
    mainWindow = createMainWindow();
    void manager.start();
  });
}
