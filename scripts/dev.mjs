import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const desktopDir = path.join(rootDir, 'apps', 'desktop');
const devServerUrl = 'http://127.0.0.1:5173';
const isWindows = process.platform === 'win32';
const pnpmCmd = isWindows ? 'pnpm.cmd' : 'pnpm';

function runCommand(command, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      stdio: 'inherit',
      shell: isWindows,
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`${command} ${args.join(' ')} exited with code ${code ?? 'unknown'}`));
    });
  });
}

async function waitForServer(url, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return;
      }
    } catch {
      // Dev server not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Timed out waiting for Vite dev server at ${url}`);
}

function killChild(child) {
  if (!child || child.exitCode !== null || child.killed) {
    return;
  }
  if (isWindows && child.pid) {
    spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    });
    return;
  }
  child.kill('SIGTERM');
}

async function main() {
  await runCommand(pnpmCmd, ['--filter', '@ostencio/shared', 'build'], rootDir);
  await runCommand(pnpmCmd, ['--filter', '@ostencio/desktop', 'build:electron'], rootDir);

  const viteProcess = spawn(pnpmCmd, ['--filter', '@ostencio/desktop', 'dev:renderer'], {
    cwd: rootDir,
    stdio: 'inherit',
    shell: isWindows,
  });

  const require = createRequire(import.meta.url);
  const electronBinary = require(path.join(desktopDir, 'node_modules', 'electron'));

  let electronProcess = null;
  const cleanup = () => {
    killChild(electronProcess);
    killChild(viteProcess);
  };

  process.on('SIGINT', () => {
    cleanup();
    process.exit(130);
  });
  process.on('SIGTERM', () => {
    cleanup();
    process.exit(143);
  });

  try {
    await waitForServer(devServerUrl);
    electronProcess = spawn(electronBinary, ['.'], {
      cwd: desktopDir,
      stdio: 'inherit',
      env: {
        ...process.env,
        OSTENCIO_DEV_SERVER_URL: devServerUrl,
      },
    });

    const exitCode = await new Promise((resolve) => {
      electronProcess.on('exit', (code) => resolve(code ?? 0));
    });
    cleanup();
    process.exit(exitCode);
  } catch (error) {
    cleanup();
    console.error(error);
    process.exit(1);
  }
}

void main();
