import { describe, expect, it } from 'vitest';
import { buildContentSecurityPolicy, isAllowedNavigationUrl, redactToken } from '../security';

describe('electron main security helpers', () => {
  it('builds a strict production CSP with connect-src none', () => {
    const csp = buildContentSecurityPolicy(false);
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("connect-src 'none'");
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).not.toContain('unsafe-eval');
  });

  it('allows dev server origin only in dev CSP', () => {
    const csp = buildContentSecurityPolicy(true);
    expect(csp).toContain('http://127.0.0.1:5173');
    expect(csp).toContain('ws://127.0.0.1:5173');
    expect(csp).not.toContain('unsafe-eval');
  });

  it('blocks external navigation URLs', () => {
    expect(isAllowedNavigationUrl('https://evil.example.com', 'http://127.0.0.1:5173')).toBe(false);
    expect(
      isAllowedNavigationUrl('http://127.0.0.1:5173/index.html', 'http://127.0.0.1:5173'),
    ).toBe(true);
    expect(isAllowedNavigationUrl('file:///D:/app/dist/index.html', null)).toBe(true);
    expect(isAllowedNavigationUrl('http://127.0.0.1:5173/index.html', null)).toBe(false);
  });

  it('redacts runtime tokens and Bearer headers', () => {
    const token = 'secret-value-1234567890-abcdef123456';
    const input = `Auth: Bearer ${token} raw=${token}`;
    const output = redactToken(input, token);
    expect(output).not.toContain(token);
    expect(output).toContain('[REDACTED]');
  });
});
