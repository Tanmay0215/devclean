import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron';
import path from 'path';
import { scan } from './services/scanner.service';
import { calculateSizes } from './services/size.service';
import { cleanFolders } from './services/cleanup.service';
import type { ScannedFolder } from '../shared/types';

const isDev = !app.isPackaged && process.env.ELECTRON_ENV !== 'production';

let mainWindow: BrowserWindow | null = null;
let activeScanController: AbortController | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 720,
    minWidth: 800,
    minHeight: 560,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0a0a0a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    show: false,
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../renderer/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ─── IPC handlers ─────────────────────────────────────────────────────────────

ipcMain.handle('select-directory', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select project root to scan',
  });
  return result.canceled ? null : result.filePaths[0] ?? null;
});

ipcMain.handle('start-scan', async (event, rootDir: string) => {
  activeScanController?.abort();
  activeScanController = new AbortController();

  const folders: ScannedFolder[] = [];

  try {
    for await (const folder of scan(rootDir, {
      signal: activeScanController.signal,
      onProgress: (p) => {
        event.sender.send('scan-progress', p);
      },
    })) {
      folders.push(folder);
    }
  } catch (err) {
    if ((err as Error)?.name !== 'AbortError') throw err;
  }

  return folders;
});

ipcMain.handle(
  'get-sizes',
  async (event, items: Array<{ id: string; path: string }>) => {
    await calculateSizes(items, (update) => {
      event.sender.send('size-update', update);
    });
  },
);

ipcMain.handle('clean-folders', async (event, paths: string[], permanent: boolean) => {
  return cleanFolders(paths, (progress) => {
    event.sender.send('clean-progress', progress);
  }, permanent);
});

ipcMain.on('cancel-scan', () => {
  activeScanController?.abort();
  activeScanController = null;
});

ipcMain.handle('get-home-dir', () => app.getPath('home'));

ipcMain.handle('reveal-in-finder', (_event, folderPath: string) => {
  shell.showItemInFolder(folderPath);
});

// ─── App lifecycle ────────────────────────────────────────────────────────────

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
