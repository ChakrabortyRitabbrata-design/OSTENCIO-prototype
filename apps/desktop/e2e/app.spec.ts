import { expect, test, _electron as electron } from '@playwright/test';
import path from 'node:path';

test('launches Electron, connects to backend, and stops cleanly with no orphan', async () => {
  const desktopRoot = path.resolve(__dirname, '..');

  const app = await electron.launch({
    args: [desktopRoot],
    env: {
      ...process.env,
    },
  });

  let backendPid: number | null = null;
  try {
    const page = await app.firstWindow();
    await expect(page.getByRole('heading', { name: 'OSTENCIO' })).toBeVisible();
    await expect(page.getByTestId('backend-status-badge')).toContainText('Connected', {
      timeout: 20_000,
    });
    await expect(page.getByTestId('protocol-version')).toHaveText('v1');

    // Verify Electron security settings are active in the renderer.
    const hasNode = await page.evaluate(
      () => typeof (globalThis as Record<string, unknown>)['process'] !== 'undefined',
    );
    expect(hasNode).toBe(false);

    // Trigger manual health check via IPC bridge.
    await page.getByRole('button', { name: 'Check health' }).click();
    await expect(page.getByTestId('backend-status-badge')).toContainText('Connected');

    // Record the backend port to confirm it stops listening after app exit.
    const portText = await page.getByTestId('backend-port').textContent();
    const port = Number(portText?.trim());
    expect(Number.isInteger(port) && port > 0).toBe(true);
    backendPid = port;
  } finally {
    await app.close();
  }

  // Confirm the loopback port is no longer accepting connections after exit.
  const portToCheck = backendPid;
  if (portToCheck !== null) {
    const net = await import('node:net');
    const stillOpen = await new Promise<boolean>((resolve) => {
      const socket = net.createConnection({ host: '127.0.0.1', port: portToCheck });
      socket.once('connect', () => {
        socket.destroy();
        resolve(true);
      });
      socket.once('error', () => {
        resolve(false);
      });
    });
    expect(stillOpen).toBe(false);
  }
});
