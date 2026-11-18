import { describe, expect, it } from 'vitest';
import { WrongPasswordError, decryptText, encryptText, isEncryptedBackup } from './backupCrypto';

describe('backup password lock', () => {
  const plain = JSON.stringify({ app: 'smart-rx-bd', prescriptions: [{ patientName: 'রহিম' }] });

  it('round-trips, including Bangla text', async () => {
    const f = await encryptText(plain, 'secret-123');
    expect(isEncryptedBackup(f)).toBe(true);
    expect(await decryptText(f, 'secret-123')).toBe(plain);
  });
  it('does not leak the plaintext', async () => {
    const f = await encryptText(plain, 'x');
    expect(JSON.stringify(f)).not.toContain('prescriptions');
    expect(JSON.stringify(f)).not.toContain('রহিম');
  });
  it('rejects a wrong password and a tampered file', async () => {
    const f = await encryptText(plain, 'right');
    await expect(decryptText(f, 'wrong')).rejects.toBeInstanceOf(WrongPasswordError);
    const bad = { ...f, data: f.data.slice(0, -4) + 'AAAA' };
    await expect(decryptText(bad, 'right')).rejects.toBeInstanceOf(WrongPasswordError);
  });
  it('uses a fresh salt and iv every time', async () => {
    const a = await encryptText(plain, 'p'), b = await encryptText(plain, 'p');
    expect(a.salt).not.toBe(b.salt);
    expect(a.data).not.toBe(b.data);
  });
  it('a plain backup is not mistaken for a locked one', () => {
    expect(isEncryptedBackup({ app: 'smart-rx-bd', format: 1, prescriptions: [] })).toBe(false);
  });
});
