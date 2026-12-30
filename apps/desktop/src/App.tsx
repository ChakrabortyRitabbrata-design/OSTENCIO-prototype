import { useEffect, useState } from 'react';
import type { BackendConnectionStatus } from '@ostencio/shared';

const INITIAL_STATUS: BackendConnectionStatus = {
  state: 'starting',
  port: null,
  version: null,
  protocolVersion: null,
  errorMessage: null,
};

const STATUS_LABEL: Record<BackendConnectionStatus['state'], string> = {
  starting: 'Starting',
  connected: 'Connected',
  error: 'Error',
  stopped: 'Stopped',
};

export function App() {
  const [status, setStatus] = useState<BackendConnectionStatus>(INITIAL_STATUS);
  const [appVersion, setAppVersion] = useState<string>('0.1.0');
  const [busy, setBusy] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    const unsubscribe = window.ostencio.onBackendStatus((next) => {
      if (active) {
        setStatus(next);
      }
    });

    void Promise.all([window.ostencio.getAppVersion(), window.ostencio.getBackendStatus()]).then(
      ([version, initialStatus]) => {
        if (!active) {
          return;
        }
        setAppVersion(version);
        setStatus(initialStatus);
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function handleCheckHealth(): Promise<void> {
    setBusy(true);
    try {
      const next = await window.ostencio.checkHealth();
      setStatus(next);
    } finally {
      setBusy(false);
    }
  }

  async function handleRetry(): Promise<void> {
    setBusy(true);
    try {
      const next = await window.ostencio.retryBackend();
      setStatus(next);
    } finally {
      setBusy(false);
    }
  }

  const isConnected = status.state === 'connected';
  const isError = status.state === 'error';

  return (
    <main className="mx-auto flex h-full max-w-4xl flex-col justify-center px-8 py-12">
      <header className="mb-8 flex items-baseline justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[var(--text)]">OSTENCIO</h1>
          <p className="mt-1 text-[14px] text-[var(--muted)]">
            Local live-wallpaper desktop foundation
          </p>
        </div>
        <span className="text-[12px] text-[var(--muted)]">v{appVersion}</span>
      </header>

      <section
        aria-labelledby="backend-status-heading"
        className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface)] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h2 id="backend-status-heading" className="text-[16px] font-medium text-[var(--text)]">
              Backend service
            </h2>
            <span
              data-testid="backend-status-badge"
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-2 rounded-[var(--radius-card)] border border-[var(--border)] px-3 py-1 text-[12px] font-medium"
              style={{
                color: isError ? 'var(--danger)' : 'var(--text)',
                borderColor: isConnected
                  ? 'var(--accent)'
                  : isError
                    ? 'var(--danger)'
                    : 'var(--border)',
              }}
            >
              <span aria-hidden="true">{isConnected ? '●' : isError ? '▲' : '○'}</span>
              {STATUS_LABEL[status.state]}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isError ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  void handleRetry();
                }}
                className="ostencio-button cursor-pointer rounded-[var(--radius-card)] px-4 py-2 text-[14px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-text)',
                }}
              >
                Retry
              </button>
            ) : (
              <button
                type="button"
                disabled={busy || !isConnected}
                onClick={() => {
                  void handleCheckHealth();
                }}
                className="ostencio-button cursor-pointer rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-[14px] font-medium text-[var(--text)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Check health
              </button>
            )}
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-4 sm:grid-cols-3">
          <div>
            <dt className="text-[12px] text-[var(--muted)]">Loopback port</dt>
            <dd
              data-testid="backend-port"
              className="mt-1 font-mono text-[14px] text-[var(--text)]"
            >
              {status.port ?? '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-[var(--muted)]">Backend version</dt>
            <dd className="mt-1 font-mono text-[14px] text-[var(--text)]">
              {status.version ?? '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-[var(--muted)]">Protocol</dt>
            <dd
              data-testid="protocol-version"
              className="mt-1 font-mono text-[14px] text-[var(--text)]"
            >
              {status.protocolVersion !== null ? `v${status.protocolVersion}` : '—'}
            </dd>
          </div>
        </dl>

        {status.errorMessage ? (
          <p
            role="alert"
            className="mt-4 rounded-[var(--radius-card)] border border-[var(--danger)] px-3 py-2 text-[14px] text-[var(--danger)]"
          >
            {status.errorMessage}
          </p>
        ) : null}
      </section>

      <footer className="mt-6 text-[12px] text-[var(--muted)]">
        Milestone M0 foundation — bound to 127.0.0.1 with bearer token authentication.
      </footer>
    </main>
  );
}
