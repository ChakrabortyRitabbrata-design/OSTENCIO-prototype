import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BackendConnectionStatus } from '@ostencio/shared';
import type { OstencioBridge } from '../../electron/preload/index';
import { App } from '../App';

function createMockBridge(initialStatus: BackendConnectionStatus): OstencioBridge {
  return {
    getAppVersion: vi.fn().mockResolvedValue('0.1.0'),
    getBackendStatus: vi.fn().mockResolvedValue(initialStatus),
    checkHealth: vi.fn().mockResolvedValue(initialStatus),
    retryBackend: vi.fn().mockResolvedValue(initialStatus),
    onBackendStatus: vi.fn().mockReturnValue(() => undefined),
  };
}

describe('App', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders connected backend status and supports manual health check', async () => {
    const connected: BackendConnectionStatus = {
      state: 'connected',
      port: 49152,
      version: '0.1.0',
      protocolVersion: 1,
      errorMessage: null,
    };
    const bridge = createMockBridge(connected);
    window.ostencio = bridge;

    render(<App />);

    expect(screen.getByRole('heading', { name: 'OSTENCIO' })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('backend-status-badge')).toHaveTextContent('Connected');
    });
    expect(screen.getByTestId('backend-port')).toHaveTextContent('49152');
    expect(screen.getByTestId('protocol-version')).toHaveTextContent('v1');

    fireEvent.click(screen.getByRole('button', { name: 'Check health' }));
    await waitFor(() => {
      expect(bridge.checkHealth).toHaveBeenCalledTimes(1);
    });
  });

  it('renders error alert and retry button when backend fails', async () => {
    const failed: BackendConnectionStatus = {
      state: 'error',
      port: null,
      version: null,
      protocolVersion: null,
      errorMessage: 'Backend exited unexpectedly (code 1).',
    };
    const recovered: BackendConnectionStatus = {
      state: 'connected',
      port: 50001,
      version: '0.1.0',
      protocolVersion: 1,
      errorMessage: null,
    };
    const bridge = createMockBridge(failed);
    bridge.retryBackend = vi.fn().mockResolvedValue(recovered);
    window.ostencio = bridge;

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Backend exited unexpectedly (code 1).');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(screen.getByTestId('backend-status-badge')).toHaveTextContent('Connected');
    });
  });
});
