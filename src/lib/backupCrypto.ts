/**
 * Optional password lock for backup files. AES-256-GCM with a key derived from the password by PBKDF2 (SHA-256,
 * 250k rounds), using the browser's built-in crypto — nothing to install and nothing leaves the computer. The
 * password is not stored anywhere, so a forgotten password cannot be recovered.
 */
export interface EncryptedBackup {
  app: 'smart-rx-bd';
  format: 1;
  encrypted: true;
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string;
  iv: string;
  data: string;
}

export class WrongPasswordError extends Error {
  constructor() { super('Wrong password, or the file is damaged. (পাসওয়ার্ড ভুল)'); }
}

const ITERATIONS = 250_000;
const enc = new TextEncoder();

const toB64 = (b: Uint8Array) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function keyFrom(password: string, salt: Uint8Array, iterations: number) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
}

export const isEncryptedBackup = (x: unknown): x is EncryptedBackup =>
  !!x && typeof x === 'object' && (x as EncryptedBackup).app === 'smart-rx-bd' && (x as EncryptedBackup).encrypted === true;

export async function encryptText(plain: string, password: string): Promise<EncryptedBackup> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFrom(password, salt, ITERATIONS);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plain)));
  return { app: 'smart-rx-bd', format: 1, encrypted: true, kdf: 'PBKDF2-SHA256', iterations: ITERATIONS, salt: toB64(salt), iv: toB64(iv), data: toB64(data) };
}

export async function decryptText(file: EncryptedBackup, password: string): Promise<string> {
  try {
    const key = await keyFrom(password, fromB64(file.salt), file.iterations);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(file.iv) as BufferSource }, key, fromB64(file.data) as BufferSource);
    return new TextDecoder().decode(plain);
  } catch {
    throw new WrongPasswordError();
  }
}
