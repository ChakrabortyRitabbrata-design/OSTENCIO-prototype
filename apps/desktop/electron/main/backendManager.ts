import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import path from 'node:path';
import type { BackendConnectionStatus, HealthResponse } from '@ostencio/shared';
import { redactToken } from './security';

const LOOPBACK_HOST = '127.0.0.1';
const HEALTH_PATH = '/api/health';
const HEALTH_TIMEOUT_MS = 15_000;
const HEALTH_POLL_INTERVAL_MS = 150;
const SHUTDOWN_GRACE_MS = 3_000;

export type BackendStatusListener = (status: BackendConnectionStatus) => void;

export function generateRuntimeToken(): string {
  return randomBytes(32).toString('base64url');
}

export async function findFreeLoopbackPort(): Promise<number> {
  return await new Promise<number>((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, LOOPBACK_HOST, () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        server.close(() => reject(new Error('Failed to allocate loopback port')));
        return;
      }
      const { port } = address;
      server.close((err) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(port);
      });
    });
  });
}

export function resolveBackendDir(appPath: string): string {
  const candidate = path.resolve(appPath, '..', '..', 'backend');
  return candidate;
}

export function resolvePythonExecutable(backendDir: string): string | null {
  const override = process.env['OSTENCIO_PYTHON']?.trim();
  if (override && existsSync(override)) {
    return override;
  }

  const venvPython =
    process.platform === 'win32'
      ? path.join(backendDir, '.venv', 'Scripts', 'python.exe')
      : path.join(backendDir, '.venv', 'bin', 'python');

  return existsSync(venvPython) ? venvPython : null;
}

export async function fetchBackendHealth(
  port: number,
  token: string,
  signal?: AbortSignal,
): Promise<HealthResponse> {
  const init: RequestInit = {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
  if (signal !== undefined) {
    init.signal = signal;
  }

  const response = await fetch(`http://${LOOPBACK_HOST}:${port}${HEALTH_PATH}`, init);
  if (!response.ok) {
    throw new Error(`Health check failed with HTTP ${response.status}`);
  }
  const data = (await response.json()) as Partial<HealthResponse>;
  if (
    data.status !== 'ok' ||
    typeof data.version !== 'string' ||
    typeof data.protocol_version !== 'number'
  ) {
    throw new Error('Health check returned unexpected payload');
  }
  return {
    status: data.status,
    version: data.version,
    protocol_version: data.protocol_version,
  };
}

function forceKillProcessTree(pid: number): Promise<void> {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      const killer = spawn('taskkill', ['/PID', String(pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      });
      killer.on('error', () => resolve());
      killer.on('exit', () => resolve());
      return;
    }

    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      // Process already exited.
    }
    resolve();
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class BackendManager {
  private readonly backendDir: string;
  private readonly listeners = new Set<BackendStatusListener>();
  private child: ChildProcess | null = null;
  private token: string | null = null;
  private port: number | null = null;
  private stopping = false;
  private status: BackendConnectionStatus = {
    state: 'stopped',
    port: null,
    version: null,
    protocolVersion: null,
    errorMessage: null,
  };

  constructor(backendDir: string) {
    this.backendDir = backendDir;
  }

  getStatus(): BackendConnectionStatus {
    return { ...this.status };
  }

  getChildPid(): number | null {
    return this.child?.pid ?? null;
  }

  subscribe(listener: BackendStatusListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setStatus(next: BackendConnectionStatus): void {
    this.status = next;
    for (const listener of this.listeners) {
      listener(this.getStatus());
    }
  }

  async start(): Promise<BackendConnectionStatus> {
    if (this.child && this.status.state === 'connected') {
      return this.getStatus();
    }

    await this.stop();
    this.stopping = false;

    const port = await findFreeLoopbackPort();
    const token = generateRuntimeToken();
    const pythonExe = resolvePythonExecutable(this.backendDir);

    this.port = port;
    this.token = token;
    this.setStatus({
      state: 'starting',
      port,
      version: null,
      protocolVersion: null,
      errorMessage: null,
    });

    const command = pythonExe ?? 'uv';
    const args = pythonExe
      ? ['-m', 'app.main']
      : ['run', '--project', this.backendDir, '--no-sync', 'python', '-m', 'app.main'];

    const child = spawn(command, args, {
      cwd: this.backendDir,
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
      env: {
        ...process.env,
        OSTENCIO_HOST: LOOPBACK_HOST,
        OSTENCIO_PORT: String(port),
        OSTENCIO_TOKEN: token,
        OSTENCIO_PARENT_PID: String(process.pid),
        OSTENCIO_WATCH_STDIN: '1',
      },
    });

    this.child = child;

    child.stdout?.on('data', (chunk: Buffer) => {
      const text = redactToken(chunk.toString('utf8').trimEnd(), token);
      if (text) {
        console.log(`[backend] ${text}`);
      }
    });

    child.stderr?.on('data', (chunk: Buffer) => {
      const text = redactToken(chunk.toString('utf8').trimEnd(), token);
      if (text) {
        console.error(`[backend] ${text}`);
      }
    });

    child.on('exit', (code, signal) => {
      if (this.child === child) {
        this.child = null;
      }
      if (!this.stopping) {
        const detail = signal ? `signal ${signal}` : `code ${code ?? 'unknown'}`;
        this.setStatus({
          state: 'error',
          port: null,
          version: null,
          protocolVersion: null,
          errorMessage: `Backend exited unexpectedly (${detail}).`,
        });
      }
    });

    child.on('error', (error) => {
      if (this.child === child) {
        this.child = null;
      }
      if (!this.stopping) {
        this.setStatus({
          state: 'error',
          port: null,
          version: null,
          protocolVersion: null,
          errorMessage: redactToken(`Failed to start backend: ${error.message}`, token),
        });
      }
    });

    const deadline = Date.now() + HEALTH_TIMEOUT_MS;
    while (Date.now() < deadline && !this.stopping && this.child === child) {
      try {
        const health = await fetchBackendHealth(port, token);
        const connected: BackendConnectionStatus = {
          state: 'connected',
          port,
          version: health.version,
          protocolVersion: health.protocol_version,
          errorMessage: null,
        };
        this.setStatus(connected);
        return this.getStatus();
      } catch {
        await delay(HEALTH_POLL_INTERVAL_MS);
      }
    }

    if (this.status.state !== 'error') {
      await this.stop();
      this.setStatus({
        state: 'error',
        port: null,
        version: null,
        protocolVersion: null,
        errorMessage: 'Timed out waiting for backend health endpoint.',
      });
    }
    return this.getStatus();
  }

  async checkHealth(): Promise<BackendConnectionStatus> {
    if (this.port === null || this.token === null || !this.child) {
      const errorStatus: BackendConnectionStatus = {
        state: 'error',
        port: null,
        version: null,
        protocolVersion: null,
        errorMessage: 'Backend is not running.',
      };
      this.setStatus(errorStatus);
      return this.getStatus();
    }

    try {
      const health = await fetchBackendHealth(this.port, this.token);
      const next: BackendConnectionStatus = {
        state: 'connected',
        port: this.port,
        version: health.version,
        protocolVersion: health.protocol_version,
        errorMessage: null,
      };
      this.setStatus(next);
      return this.getStatus();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Health check failed.';
      const next: BackendConnectionStatus = {
        state: 'error',
        port: this.port,
        version: null,
        protocolVersion: null,
        errorMessage: redactToken(message, this.token),
      };
      this.setStatus(next);
      return this.getStatus();
    }
  }

  async stop(): Promise<void> {
    this.stopping = true;
    const child = this.child;
    this.child = null;

    if (!child) {
      this.token = null;
      this.port = null;
      this.setStatus({
        state: 'stopped',
        port: null,
        version: null,
        protocolVersion: null,
        errorMessage: null,
      });
      return;
    }

    const pid = child.pid;
    const exitPromise = new Promise<void>((resolve) => {
      if (child.exitCode !== null || child.signalCode !== null) {
        resolve();
        return;
      }
      child.once('exit', () => resolve());
    });

    try {
      child.stdin?.end();
    } catch {
      // Stdin may already be closed.
    }

    try {
      child.kill('SIGTERM');
    } catch {
      // Child may already be exiting.
    }

    const exitedGracefully = await Promise.race([
      exitPromise.then(() => true),
      delay(SHUTDOWN_GRACE_MS).then(() => false),
    ]);

    if (!exitedGracefully && pid !== undefined) {
      await forceKillProcessTree(pid);
      await exitPromise;
    }

    this.token = null;
    this.port = null;
    this.setStatus({
      state: 'stopped',
      port: null,
      version: null,
      protocolVersion: null,
      errorMessage: null,
    });
  }
}
