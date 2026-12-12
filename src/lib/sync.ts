/**
 * Cloud backup and sync for a signed-in user (Supabase `user_data` table).
 *
 * What syncs: logbook, CME record + target, tool favourites, rehearsal progress.
 * The ward list syncs only after the user turns it on with a passphrase, and
 * then only end-to-end encrypted (lib/syncCrypto; owner decision 2026-12-11,
 * replacing "never" from 2026-10-24); the database accepts only ciphertext for
 * that key. MDT case sheets, stents and pre-op checklists never sync, and the
 * database rejects their keys outright.
 *
 * Each key is one JSON document with a version number. A sync reads the
 * remote copy, merges it three-way with this device's copy (lib/syncMerge),
 * and writes back only if the version is still the one it read, so two
 * devices syncing at once can't overwrite each other.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { getJSON, removeItem, setJSON } from './storage';
import {
  clearSyncSecret,
  decryptJson,
  deriveKey,
  encryptJson,
  isEnvelope,
  loadSyncSecret,
  newSalt,
  saveSyncSecret,
  type SyncSecret,
} from './syncCrypto';
import { mergeSynced, sameJson, syncBaseKey, type SyncKind } from './syncMerge';

/** The ward list (RoundingScreen). Its photos are files, not this key, and never sync. */
export const WARD_SYNC_KEY = 'uroapp.rounding.v1';

export const SYNCED: ReadonlyArray<{ key: string; kind: SyncKind; encrypted?: true }> = [
  { key: 'uroapp.oplog.v1', kind: 'collection' },
  { key: 'uroapp.cme.v1', kind: 'collection' },
  { key: 'uroapp.cme.target.v1', kind: 'value' },
  { key: 'uroapp.tools.v1', kind: 'value' },
  { key: 'uroapp.rehearsal.v1', kind: 'collection' },
  { key: WARD_SYNC_KEY, kind: 'collection', encrypted: true },
  // Referral (consult) cases, beside the ward list (owner, 2026-12-12).
  { key: 'uroapp.referrals.v1', kind: 'collection', encrypted: true },
];

const ENCRYPTED_KEYS = SYNCED.filter((s) => s.encrypted).map((s) => s.key);

export const SYNCED_KEYS: ReadonlySet<string> = new Set(SYNCED.map((s) => s.key));

const TABLE = 'user_data';
const MAX_ATTEMPTS = 3;

/** True while sync itself is writing local storage, so those writes don't schedule another sync. */
let applying = false;
export const isApplyingSync = () => applying;

interface RemoteRow {
  key: string;
  value: unknown;
  version: number;
}

async function readRemote(client: SupabaseClient, key: string): Promise<RemoteRow | null> {
  const { data, error } = await client.from(TABLE).select('key, value, version').eq('key', key).maybeSingle();
  if (error) throw error;
  return (data as RemoteRow | null) ?? null;
}

/** Remote row with its value decrypted when the key is an encrypted one. */
async function readPlain(client: SupabaseClient, key: string, secret: SyncSecret | null): Promise<RemoteRow | null> {
  const row = await readRemote(client, key);
  if (!row || !secret) return row;
  if (!isEnvelope(row.value)) throw new Error('The cloud copy of the ward list is not encrypted, so it was not used.');
  return { ...row, value: await decryptJson(secret, row.value) };
}

/** Writes `value` if the remote version is still `expected`; false means someone else wrote first. */
async function writeRemote(
  client: SupabaseClient,
  key: string,
  value: unknown,
  expected: RemoteRow | null,
): Promise<boolean> {
  if (!expected) {
    const { error } = await client.from(TABLE).insert({ key, value, version: 1 });
    if (!error) return true;
    if (error.code === '23505') return false; // another device created it first
    throw error;
  }
  const { data, error } = await client
    .from(TABLE)
    .update({ value, version: expected.version + 1, updated_at: new Date().toISOString() })
    .eq('key', key)
    .eq('version', expected.version)
    .select('version');
  if (error) throw error;
  return (data ?? []).length > 0;
}

/** `secret` is set for encrypted keys: the server then only ever sees `encryptJson` output. */
async function syncKey(
  client: SupabaseClient,
  key: string,
  kind: SyncKind,
  secret: SyncSecret | null,
): Promise<boolean> {
  const local = await getJSON<unknown>(key, undefined);
  const base = await getJSON<unknown>(syncBaseKey(key), undefined);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const remote = await readPlain(client, key, secret);
    if (secret && !remote && base !== undefined) {
      // Synced before, now gone: turned off on another device. Follow it, don't re-upload.
      await clearSyncSecret();
      await removeItem(syncBaseKey(key));
      return false;
    }
    if (local === undefined && !remote) return false; // never used on any device yet
    const merged = mergeSynced(kind, base, local, remote?.value);

    if (!remote || !sameJson(merged, remote.value)) {
      const upload = secret ? await encryptJson(secret, merged) : merged;
      if (!(await writeRemote(client, key, upload, remote))) continue; // lost the race — re-read and re-merge
    }

    // Edited on this device while we were talking to the server? Leave both the
    // data and the snapshot alone; that edit already scheduled the next sync,
    // which will merge it with what was just uploaded.
    if (!sameJson(await getJSON<unknown>(key, undefined), local)) return false;

    // "Nothing saved" and "empty list" are the same to the screens.
    const emptyBoth = local === undefined && Array.isArray(merged) && merged.length === 0;
    const changedLocal = !emptyBoth && !sameJson(merged, local);
    applying = true;
    try {
      if (changedLocal) await setJSON(key, merged);
      await setJSON(syncBaseKey(key), merged);
    } finally {
      applying = false;
    }
    return changedLocal;
  }
  throw new Error('Another device kept syncing at the same time. Try again in a moment.');
}

/** Syncs every key; resolves to true if this device's data changed (screens should reload). */
export async function syncAll(client: SupabaseClient): Promise<boolean> {
  let secret = await loadSyncSecret();
  let changed = false;
  for (const { key, kind, encrypted } of SYNCED) {
    if (encrypted && !secret) continue; // ward list sync is off on this device
    if (await syncKey(client, key, kind, encrypted ? secret : null)) changed = true;
    // Turned off on another device (syncKey cleared the key): stop for the rest too.
    if (encrypted && secret) secret = await loadSyncSecret();
  }
  return changed;
}

export async function isWardSyncOn(): Promise<boolean> {
  return (await loadSyncSecret()) !== null;
}

/**
 * Turns on encrypted ward list sync on this device. If another device already
 * set it up, the passphrase must open that copy (else WrongPassphraseError);
 * otherwise this device sets the passphrase for the account. Run syncAll after.
 */
export async function enableWardSync(client: SupabaseClient, passphrase: string): Promise<void> {
  let row: RemoteRow | null = null;
  for (const key of ENCRYPTED_KEYS) {
    row = await readRemote(client, key);
    if (row) break;
  }
  if (row && isEnvelope(row.value)) {
    const secret = { salt: row.value.salt, key: await deriveKey(passphrase, row.value.salt, row.value.iter) };
    await decryptJson(secret, row.value);
    await saveSyncSecret(secret);
  } else {
    const salt = newSalt();
    await saveSyncSecret({ salt, key: await deriveKey(passphrase, salt) });
  }
  // Treat this device's lists as new, so nothing on either side reads as deleted.
  await Promise.all(ENCRYPTED_KEYS.map((k) => removeItem(syncBaseKey(k))));
}

/** Turns it off for the account: deletes the cloud copy. Each device keeps its own list. */
export async function disableWardSync(client: SupabaseClient): Promise<void> {
  for (const key of ENCRYPTED_KEYS) {
    const { error } = await client.from(TABLE).delete().eq('key', key);
    if (error) throw error;
  }
  await clearSyncSecret();
  await Promise.all(ENCRYPTED_KEYS.map((k) => removeItem(syncBaseKey(k))));
}

/**
 * Forget what was last synced (sign-out, account deletion). Optionally also
 * removes the synced data from this device — for a phone that changes hands.
 */
export async function forgetSync(removeLocalData: boolean): Promise<void> {
  // A ward list that was never synced has no cloud copy, so it is never removed here.
  const wardSynced = await isWardSyncOn();
  applying = true;
  try {
    await Promise.all(
      SYNCED.flatMap(({ key, encrypted }) => [
        removeItem(syncBaseKey(key)),
        ...(removeLocalData && (!encrypted || wardSynced) ? [removeItem(key)] : []),
      ]),
    );
    await clearSyncSecret();
  } finally {
    applying = false;
  }
}
