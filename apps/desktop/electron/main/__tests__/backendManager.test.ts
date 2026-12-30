import { describe, expect, it } from 'vitest';
import { findFreeLoopbackPort, generateRuntimeToken } from '../backendManager';

describe('backendManager helpers', () => {
  it('generates distinct 256-bit base64url runtime tokens', () => {
    const first = generateRuntimeToken();
    const second = generateRuntimeToken();
    expect(first.length).toBeGreaterThanOrEqual(43);
    expect(first).not.toBe(second);
    expect(first).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('allocates a valid ephemeral loopback port', async () => {
    const port = await findFreeLoopbackPort();
    expect(Number.isInteger(port)).toBe(true);
    expect(port).toBeGreaterThan(0);
    expect(port).toBeLessThanOrEqual(65535);
  });
});
