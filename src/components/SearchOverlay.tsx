import { useEffect, useMemo, useRef, useState } from 'react';
import { SEARCH_INDEX, type SearchItem } from '@/data/searchIndex';
import type { Screen, ScreenLink } from '@/navigation';
import { SearchIcon } from './icons';
import { searchItems } from '@/lib/search';
import { useBackHandler } from '@/lib/backButton';

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (screen: Screen) => void;
  /** Opens one calculator on its own screen. */
  onOpenCalculator: (id: string) => void;
  /** Opens one pediatric tool on its own screen. */
  onOpenPediatricTool: (id: string) => void;
  /** Follows a deeper link, e.g. one procedure or on-call pathway. */
  onOpenLink: (link: ScreenLink) => void;
}

/** App-wide quick search — jumps straight to the matching tool, page or pathway. */
export function SearchOverlay({
  open,
  onClose,
  onNavigate,
  onOpenCalculator,
  onOpenPediatricTool,
  onOpenLink,
}: SearchOverlayProps) {
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useBackHandler(onClose, open);

  useEffect(() => {
    if (open) {
      setQ('');
      // focus after paint
      queueMicrotask(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return SEARCH_INDEX.slice(0, 8);
    return searchItems(SEARCH_INDEX, term, 20);
  }, [q]);

  if (!open) return null;

  function go(item: SearchItem) {
    if (item.calcId) onOpenCalculator(item.calcId);
    else if (item.pedsId) onOpenPediatricTool(item.pedsId);
    else if (item.link) onOpenLink(item.link);
    else onNavigate(item.screen);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-navy/80 px-4 pt-[12dvh] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-[16px] border border-line bg-navy-2 shadow-[0_30px_70px_-30px_rgba(0,0,0,.8)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4">
          <SearchIcon className="text-[18px] text-muted-2" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search calculators, procedures, emergencies…"
            className="w-full bg-transparent py-3.5 text-[15px] text-ink outline-none placeholder:text-muted-2"
          />
          <button type="button" onClick={onClose} className="text-[12px] text-muted-2 hover:text-ink">
            Esc
          </button>
        </div>

        <ul className="max-h-[60dvh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <li className="px-3 py-4 text-center text-[13px] text-muted-2">No matches.</li>
          ) : (
            results.map((item) => (
              <li key={`${item.screen}-${item.label}`}>
                <button
                  type="button"
                  onClick={() => go(item)}
                  className="flex w-full items-center justify-between rounded-[10px] px-3 py-2.5 text-left transition-colors hover:bg-steel"
                >
                  <span className="text-[14px] font-medium text-ink">{item.label}</span>
                  <span className="ml-3 shrink-0 text-[12px] text-muted-2">{item.sub}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
