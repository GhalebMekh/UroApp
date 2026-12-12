import { useMemo, useState } from 'react';
import { CONDITION_GROUPS, hasCondition, toggleCondition } from '@/data/conditions';
import { useBackHandler } from '@/lib/backButton';
import { CheckIcon, SearchIcon } from './icons';
import { cn } from '@/lib/cn';

/**
 * Scroll-and-tap list of common medical conditions for a history field
 * (owner 2026-12-12). Each tap adds or removes the name in the field's text,
 * so anything typed by hand stays as it is.
 */
export function ConditionPicker({
  value,
  onChange,
  onClose,
}: {
  value: string;
  onChange: (v: string) => void;
  onClose: () => void;
}) {
  useBackHandler(onClose);
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return CONDITION_GROUPS;
    return CONDITION_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => i.toLowerCase().includes(needle)) })).filter(
      (g) => g.items.length,
    );
  }, [q]);

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Medical conditions"
        className="flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[16px] border border-line bg-navy-2 sm:rounded-[16px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <h3 className="text-[16px] font-medium text-ink">Medical conditions</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-[10px] bg-violet-deep px-4 text-[14px] font-medium text-white transition hover:bg-violet-press"
          >
            Done
          </button>
        </div>
        <div className="mx-4 mb-2 flex items-center gap-2 rounded-[10px] border border-line bg-navy px-3">
          <SearchIcon className="text-[16px] text-muted-2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search"
            className="min-h-[44px] w-full bg-transparent text-[14px] text-ink outline-none placeholder:text-muted-2"
          />
        </div>
        <div className="overflow-y-auto overscroll-contain px-2 [-webkit-overflow-scrolling:touch] pb-[max(16px,env(safe-area-inset-bottom))]">
          {groups.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-muted-2">No matches</p>}
          {groups.map((g) => (
            <section key={g.title} className="mb-2">
              <h4 className="px-3 pb-1 pt-3 text-[12px] font-medium text-muted-2">{g.title}</h4>
              <ul>
                {g.items.map((name) => {
                  const on = hasCondition(value, name);
                  return (
                    <li key={name}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => onChange(toggleCondition(value, name))}
                        className={cn(
                          'flex min-h-[44px] w-full items-center justify-between rounded-[10px] px-3 text-left text-[14px] transition-colors',
                          on ? 'bg-violet/10 font-medium text-violet-soft' : 'text-ink hover:bg-steel',
                        )}
                      >
                        {name}
                        {on && <CheckIcon className="text-[16px]" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
