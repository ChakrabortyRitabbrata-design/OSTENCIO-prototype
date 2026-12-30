import { contextBridge, ipcRenderer } from 'electron';
import type { BackendConnectionStatus } from '@ostencio/shared';

export interface OstencioBridge {
  getAppVersion: () => Promise<string>;
  getBackendStatus: () => Promise<BackendConnectionStatus>;
  checkHealth: () => Promise<BackendConnectionStatus>;
  retryBackend: () => Promise<BackendConnectionStatus>;
  onBackendStatus: (listener: (status: BackendConnectionStatus) => void) => () => void;
}

const bridge: OstencioBridge = {
  getAppVersion: () => ipcRenderer.invoke('ostencio:get-app-version') as Promise<string>,
  getBackendStatus: () =>
    ipcRenderer.invoke('ostencio:get-backend-status') as Promise<BackendConnectionStatus>,
  checkHealth: () =>
    ipcRenderer.invoke('ostencio:check-health') as Promise<BackendConnectionStatus>,
  retryBackend: () =>
    ipcRenderer.invoke('ostencio:retry-backend') as Promise<BackendConnectionStatus>,
  onBackendStatus: (listener) => {
    const handler = (_event: Electron.IpcRendererEvent, status: BackendConnectionStatus): void => {
      listener(status);
    };
    ipcRenderer.on('ostencio:backend-status', handler);
    return () => {
      ipcRenderer.removeListener('ostencio:backend-status', handler);
    };
  },
};

contextBridge.exposeInMainWorld('ostencio', bridge);
