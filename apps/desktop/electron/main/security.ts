const DEV_CSP_ORIGIN = 'http://127.0.0.1:5173';
const DEV_WS_ORIGIN = 'ws://127.0.0.1:5173';

export function buildContentSecurityPolicy(isDev: boolean): string {
  if (isDev) {
    return [
      "default-src 'none'",
      `script-src 'self' 'unsafe-inline' ${DEV_CSP_ORIGIN}`,
      `style-src 'self' 'unsafe-inline' ${DEV_CSP_ORIGIN}`,
      `img-src 'self' data: ${DEV_CSP_ORIGIN}`,
      `font-src 'self' ${DEV_CSP_ORIGIN}`,
      `connect-src 'self' ${DEV_WS_ORIGIN} ${DEV_CSP_ORIGIN}`,
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'none'",
    ].join('; ');
  }

  return [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ');
}

export function isAllowedNavigationUrl(targetUrl: string, devServerUrl: string | null): boolean {
  if (devServerUrl && targetUrl.startsWith(devServerUrl)) {
    return true;
  }
  return targetUrl.startsWith('file://');
}

export function redactToken(text: string, secretToken: string): string {
  let scrubbed = text.replace(/bearer\s+[A-Za-z0-9._\-~+/]+=*/gi, 'Bearer [REDACTED]');
  if (secretToken && scrubbed.includes(secretToken)) {
    scrubbed = scrubbed.split(secretToken).join('[REDACTED]');
  }
  return scrubbed;
}
