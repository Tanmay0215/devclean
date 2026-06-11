import { contextBridge, ipcRenderer } from 'electron';
import type { DevCleanBridge, ScanProgress, SizeUpdate, CleanProgress } from '../shared/types';

function makeEventBinding<T>(channel: string) {
  return (cb: (data: T) => void): (() => void) => {
    const listener = (_: Electron.IpcRendererEvent, data: T) => cb(data);
    ipcRenderer.on(channel, listener);
    return () => ipcRenderer.removeListener(channel, listener);
  };
}

const api: DevCleanBridge = {
  selectDirectory: () => ipcRenderer.invoke('select-directory'),
  getHomeDir:      () => ipcRenderer.invoke('get-home-dir'),

  startScan: (dir: string) => ipcRenderer.invoke('start-scan', dir),

  getSizes: (items) => ipcRenderer.invoke('get-sizes', items),

  cleanFolders: (paths, permanent) => ipcRenderer.invoke('clean-folders', paths, permanent ?? false),

  cancelScan: () => ipcRenderer.send('cancel-scan'),

  revealInFinder: (path: string) => ipcRenderer.invoke('reveal-in-finder', path),

  onScanProgress:  makeEventBinding<ScanProgress>('scan-progress'),
  onSizeUpdate:    makeEventBinding<SizeUpdate>('size-update'),
  onCleanProgress: makeEventBinding<CleanProgress>('clean-progress'),
};

contextBridge.exposeInMainWorld('devClean', api);
