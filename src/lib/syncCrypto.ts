/**
 * End-to-end encryption for synced data that holds patient detail (the ward
 * list; owner decision 2026-12-11). The data is encrypted on the device with a
 * key derived from a passphrase only the user knows, so the server stores
 * ciphertext it cannot read. The passphrase itself is never stored or sent;
 * each device keeps the derived key locally (never synced).
 *
 * AES-GCM 256 with a fresh 96-bit IV per write; key from PBKDF2-HMAC-SHA256,
 * 600,000 iterations (OWASP Password Storage Cheat Sheet:
 * https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
 */
import { getJSON, removeItem, setJSON } from './storage';

const SECRET_KEY = 'uroapp.syncsecret.v1';
export const ALG = 'aes-gcm-256/pbkdf2-sha256';
export const ITERATIONS = 600_000;
export const PASSPHRASE_MIN = 10;

/** What the server stores in place of the data. */
export interface Envelope {
  alg: typeof ALG;
  iter: number;
  salt: string; // base64, one per account, shared by all devices
  iv: string; // base64, new on every write
  ct: string; // base64 ciphertext + GCM tag
}

interface StoredSecret {
  salt: string;
  key: string; // base64 raw AES key
}

export interface SyncSecret {
  salt: string;
  key: CryptoKey;
}

export class WrongPassphraseError extends Error {
  constructor(message = 'That passphrase doesn’t match the one set on your other device.') {
    super(message);
    this.name = 'WrongPassphraseError';
  }
}

const enc = new TextEncoder();
const dec = new TextDecoder();

function toB64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromB64(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

export function isEnvelope(v: unknown): v is Envelope {
  if (!v || typeof v !== 'object') return false;
  const e = v as Record<string, unknown>;
  return e.alg === ALG && typeof e.salt === 'string' && typeof e.iv === 'string' && typeof e.ct === 'string';
}

export function newSalt(): string {
  return toB64(crypto.getRandomValues(new Uint8Array(16)));
}

export async function deriveKey(passphrase: string, salt: string, iterations = ITERATIONS): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase.normalize('NFC')), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromB64(salt), iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    true, // extractable, so this device can remember it without the passphrase
    ['encrypt', 'decrypt'],
  );
}

export async function encryptJson(secret: SyncSecret, value: unknown): Promise<Envelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, secret.key, enc.encode(JSON.stringify(value)));
  return { alg: ALG, iter: ITERATIONS, salt: secret.salt, iv: toB64(iv), ct: toB64(new Uint8Array(ct)) };
}

/** Throws WrongPassphraseError if the key (or salt) is not the one the data was written with. */
export async function decryptJson(secret: SyncSecret, envelope: Envelope): Promise<unknown> {
  if (envelope.salt !== secret.salt) {
    throw new WrongPassphraseError(
      'Ward list sync was set up again on another device with a new passphrase. Turn it off and on here, using that passphrase.',
    );
  }
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(envelope.iv) }, secret.key, fromB64(envelope.ct));
    return JSON.parse(dec.decode(pt));
  } catch {
    throw new WrongPassphraseError();
  }
}

export async function loadSyncSecret(): Promise<SyncSecret | null> {
  const s = await getJSON<StoredSecret | null>(SECRET_KEY, null);
  if (!s || typeof s.salt !== 'string' || typeof s.key !== 'string') return null;
  const key = await crypto.subtle.importKey('raw', fromB64(s.key), 'AES-GCM', true, ['encrypt', 'decrypt']);
  return { salt: s.salt, key };
}

export async function saveSyncSecret(secret: SyncSecret): Promise<void> {
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', secret.key));
  await setJSON(SECRET_KEY, { salt: secret.salt, key: toB64(raw) } satisfies StoredSecret);
}

export async function clearSyncSecret(): Promise<void> {
  await removeItem(SECRET_KEY);
}
