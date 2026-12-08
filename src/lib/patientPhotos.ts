/**
 * Clinical photos on ward patients and stent entries (owner, 2026-11-26):
 * e.g. urine colour in the catheter bag, a wound, a KUB showing the stent.
 *
 * Privacy (owner's choice): photos live only inside UroApp. They are never
 * saved to the Photos library, never synced (not in sync.ts's allowlist), sit
 * behind the PIN / Face ID lock, are deleted with their patient or stent, and
 * are wiped by "Forgot PIN". In the iOS app each photo is a JPEG in the app's
 * private Data directory; on the web (development) it falls back to storage.
 */
import { Capacitor } from '@capacitor/core';
import { compressImage } from './cmeCertificates';
import { getItem, getJSON, removeItem, setItem, setJSON } from './storage';

export const PHOTOS_KEY = 'uroapp.photos.v1';
const DIR = 'patient-photos';

/** Who a photo belongs to: `ward:<patientId>` or `stent:<stentId>`. */
export type PhotoOwner = `ward:${string}` | `stent:${string}`;

export interface PhotoMeta {
  id: string;
  owner: PhotoOwner;
  /** ISO time the photo was added. */
  takenAt: string;
}

const webKey = (id: string) => `uroapp.photo.${id}`;
const filePath = (id: string) => `${DIR}/${id}.jpg`;
const fs = () => import('@capacitor/filesystem');

async function readIndex(): Promise<PhotoMeta[]> {
  const raw = await getJSON<unknown>(PHOTOS_KEY, []);
  return Array.isArray(raw)
    ? raw.filter(
        (p): p is PhotoMeta =>
          typeof p === 'object' && p !== null && typeof (p as PhotoMeta).id === 'string' && typeof (p as PhotoMeta).owner === 'string',
      )
    : [];
}

/** Newest first. */
export function sortPhotos(photos: PhotoMeta[]): PhotoMeta[] {
  return [...photos].sort((a, b) => b.takenAt.localeCompare(a.takenAt));
}

export async function listPhotos(owner: PhotoOwner): Promise<PhotoMeta[]> {
  return sortPhotos((await readIndex()).filter((p) => p.owner === owner));
}

async function writeFile(id: string, dataUrl: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return setItem(webKey(id), dataUrl);
  const { Filesystem, Directory } = await fs();
  await Filesystem.writeFile({
    path: filePath(id),
    data: dataUrl.slice(dataUrl.indexOf(',') + 1),
    directory: Directory.Data,
    recursive: true,
  });
}

async function deleteFile(id: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return removeItem(webKey(id));
  const { Filesystem, Directory } = await fs();
  try {
    await Filesystem.deleteFile({ path: filePath(id), directory: Directory.Data });
  } catch {
    /* already gone */
  }
}

/** The photo as a data URL, or null if its file is missing. */
export async function loadPhoto(id: string): Promise<string | null> {
  if (!Capacitor.isNativePlatform()) return getItem(webKey(id));
  const { Filesystem, Directory } = await fs();
  try {
    const { data } = await Filesystem.readFile({ path: filePath(id), directory: Directory.Data });
    return typeof data === 'string' ? `data:image/jpeg;base64,${data}` : null;
  } catch {
    return null;
  }
}

export async function addPhoto(owner: PhotoOwner, file: File): Promise<PhotoMeta> {
  const dataUrl = await compressImage(file);
  const meta: PhotoMeta = { id: crypto.randomUUID(), owner, takenAt: new Date().toISOString() };
  await writeFile(meta.id, dataUrl);
  await setJSON(PHOTOS_KEY, [...(await readIndex()), meta]);
  return meta;
}

export async function deletePhoto(id: string): Promise<void> {
  await deleteFile(id);
  await setJSON(
    PHOTOS_KEY,
    (await readIndex()).filter((p) => p.id !== id),
  );
}

/** Delete every photo of a patient or stent (called when it is deleted). */
export async function deleteOwnerPhotos(owner: PhotoOwner): Promise<void> {
  const all = await readIndex();
  const gone = all.filter((p) => p.owner === owner);
  if (gone.length === 0) return;
  await Promise.all(gone.map((p) => deleteFile(p.id)));
  await setJSON(
    PHOTOS_KEY,
    all.filter((p) => p.owner !== owner),
  );
}

/** "Forgot PIN": wipe every photo and the index. */
export async function deleteAllPhotos(): Promise<void> {
  const all = await readIndex();
  await Promise.all(all.map((p) => deleteFile(p.id)));
  await removeItem(PHOTOS_KEY);
}
