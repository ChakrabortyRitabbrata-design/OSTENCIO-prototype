import type { OstencioBridge } from '../../electron/preload/index';

declare global {
  interface Window {
    ostencio: OstencioBridge;
  }
}

export {};
