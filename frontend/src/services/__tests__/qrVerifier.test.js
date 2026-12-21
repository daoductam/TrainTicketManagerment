import { describe, expect, test } from 'vitest';
import { localDateTimeString, verifyQrToken } from '../qrVerifier.js';

describe('QR verifier helpers', () => {
  test('formats a local date-time for the backend LocalDateTime contract', () => {
    expect(localDateTimeString(new Date('2026-12-18T16:20:30Z'))).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
  });

  test('rejects malformed or unverifiable tokens before network sync', async () => {
    await expect(verifyQrToken('not-a-jws', null)).resolves.toBe(false);
    await expect(verifyQrToken('a.b.c', { publicKeyPem: 'invalid' })).resolves.toBe(false);
  });
});
