import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { useBackHandler } from '@/lib/backButton';
import { cn } from '@/lib/cn';
import { addPhoto, deletePhoto, listPhotos, loadPhoto, type PhotoMeta, type PhotoOwner } from '@/lib/patientPhotos';

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const ANDROID = Capacitor.getPlatform() === 'android';
const addBtn =
  'min-h-[44px] rounded-[10px] border border-dashed border-line bg-navy px-3 text-[13px] font-medium text-muted hover:border-violet hover:text-ink disabled:opacity-60';

/**
 * Photos attached to one ward patient or stent entry. "Add a photo" opens the
 * iOS sheet (Take Photo or Photo Library); Android gets separate camera and
 * gallery buttons. The photo is shrunk and kept inside UroApp only
 * (lib/patientPhotos.ts).
 */
export function PhotoStrip({ owner }: { owner: PhotoOwner }) {
  const [photos, setPhotos] = useState<PhotoMeta[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<PhotoMeta | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  useBackHandler(() => {
    setOpen(null);
    setConfirming(false);
  }, open !== null);

  async function refresh() {
    const list = await listPhotos(owner);
    setPhotos(list);
    const loaded = await Promise.all(list.map(async (p) => [p.id, await loadPhoto(p.id)] as const));
    setUrls(Object.fromEntries(loaded.filter((e): e is readonly [string, string] => e[1] !== null)));
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when the owner changes
  }, [owner]);

  async function onPick(el: HTMLInputElement) {
    const file = el.files?.[0];
    el.value = ''; // picking the same file again still fires
    if (!file) return;
    setBusy(true);
    setError(false);
    try {
      await addPhoto(owner, file);
      await refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  async function remove(p: PhotoMeta) {
    await deletePhoto(p.id);
    setOpen(null);
    setConfirming(false);
    await refresh();
  }

  return (
    <div>
      {photos.length > 0 && (
        <div className="mb-3 grid grid-cols-3 gap-2">
          {photos.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setOpen(p)}
              className="overflow-hidden rounded-[10px] border border-line bg-navy text-left"
            >
              {urls[p.id] ? (
                <img src={urls[p.id]} alt={`Photo from ${when(p.takenAt)}`} className="aspect-square w-full object-cover" />
              ) : (
                <div className="aspect-square w-full" />
              )}
              <div className="px-2 py-1.5 font-mono text-[12px] text-muted-2">{when(p.takenAt)}</div>
            </button>
          ))}
        </div>
      )}

      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => void onPick(e.currentTarget)} />
      {ANDROID ? (
        // Android's picker offers only the gallery, so the camera gets its own button.
        <>
          <input
            ref={camera}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => void onPick(e.currentTarget)}
          />
          {busy ? (
            <div className={cn(addBtn, 'flex items-center justify-center opacity-60')}>Saving photo…</div>
          ) : (
            <div className="flex gap-2">
              <button type="button" onClick={() => camera.current?.click()} className={cn(addBtn, 'flex-1')}>
                Take a photo
              </button>
              <button type="button" onClick={() => input.current?.click()} className={cn(addBtn, 'flex-1')}>
                Choose a photo
              </button>
            </div>
          )}
        </>
      ) : (
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className={cn(addBtn, 'w-full')}>
          {busy ? 'Saving photo…' : 'Add a photo'}
        </button>
      )}
      {error && <p className="mt-2 text-[12px] text-crimson">That image couldn't be read. Try another photo.</p>}
      <p className="mt-2 text-[12px] text-muted-2">
        Kept inside UroApp only, never in Photos or the cloud. Keep faces, names and wristbands out of the frame.
      </p>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo"
          className="fixed inset-0 z-50 flex flex-col bg-black/95 px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-[max(16px,env(safe-area-inset-top))]"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[13px] text-white/80">{when(open.takenAt)}</span>
            <button
              type="button"
              onClick={() => {
                setOpen(null);
                setConfirming(false);
              }}
              className="min-h-[44px] px-2 text-[14px] font-medium text-white"
            >
              Close
            </button>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center py-4">
            {urls[open.id] && <img src={urls[open.id]} alt="" className="max-h-full max-w-full rounded-[12px] object-contain" />}
          </div>
          {confirming ? (
            <div className="space-y-2">
              <p className="text-center text-[13px] text-white/80">Delete this photo? This can't be undone.</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfirming(false)} className="min-h-[44px] flex-1 rounded-[10px] border border-white/30 text-[14px] text-white">
                  Cancel
                </button>
                <button type="button" onClick={() => void remove(open)} className="min-h-[44px] flex-1 rounded-[10px] bg-crimson text-[14px] font-medium text-white">
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="min-h-[44px] w-full rounded-[10px] border border-white/30 text-[14px] text-white">
              Delete photo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
