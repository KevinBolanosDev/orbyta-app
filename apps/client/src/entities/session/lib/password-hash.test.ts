import { bytesToHex, equalHex, hexToBytes } from './hash-format';
import { hashSecret, verifySecret } from './password-hash';
import { hashSecret as hashWeb, verifySecret as verifyWeb } from './password-hash.web';

// expo-crypto usa el SHA-256 de Node en Jest (jest.setup.ts); Web Crypto es el de Node.

describe('password hash (Android, iOS)', () => {
  it('salts every hash and verifies only the right secret', async () => {
    const first = await hashSecret('Cafe2026!');
    const second = await hashSecret('Cafe2026!');
    expect(first).toMatchObject({ algorithm: 'sha256', iterations: 1 });
    expect(first.salt).toHaveLength(32);
    expect(first.hash).toHaveLength(64);
    expect(first.salt).not.toBe(second.salt);
    expect(first.hash).not.toBe(second.hash);
    await expect(verifySecret('Cafe2026!', first)).resolves.toBe(true);
    await expect(verifySecret('cafe2026!', first)).resolves.toBe(false);
  });

  it('does not accept a hash made on another platform', async () => {
    const web = await hashWeb('1234', 10);
    await expect(verifySecret('1234', web)).resolves.toBe(false);
  });
});

describe('password hash (web)', () => {
  it('stretches with PBKDF2 and keeps verifying with the stored iterations', async () => {
    const stored = await hashWeb('Cafe2026!', 10);
    expect(stored).toMatchObject({ algorithm: 'pbkdf2-sha256', iterations: 10 });
    await expect(verifyWeb('Cafe2026!', stored)).resolves.toBe(true);
    await expect(verifyWeb('Otra2026!', stored)).resolves.toBe(false);
    const native = await hashSecret('Cafe2026!');
    await expect(verifyWeb('Cafe2026!', native)).resolves.toBe(false);
  });

  it('uses the OWASP iterations by default', async () => {
    const stored = await hashWeb('x');
    expect(stored.iterations).toBe(600_000);
  });
});

describe('hash format', () => {
  it('converts hex both ways and compares in constant time', () => {
    const bytes = Uint8Array.from([0, 15, 255]);
    expect(bytesToHex(bytes)).toBe('000fff');
    expect(hexToBytes('000fff')).toEqual(bytes);
    expect(equalHex('abcd', 'abcd')).toBe(true);
    expect(equalHex('abcd', 'abce')).toBe(false);
    expect(equalHex('abcd', 'abc')).toBe(false);
  });
});
