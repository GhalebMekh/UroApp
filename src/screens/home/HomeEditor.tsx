import { cn } from '@/lib/cn';
import { DEFAULT_LAYOUT, MAX_QUICK, setHomeLayout, toggleTile, updateHomeLayout, type HomeCard, type HomeLayout } from '@/lib/homeLayout';
import { CheckIcon } from '@/components/icons';
import { DashCard } from './DashCard';
import { DEFAULT_QUICK, TILES } from './quickTiles';

/** The cards that can sit under the shortcut tiles, with what each shows. */
const CARDS: { id: Exclude<HomeCard, 'quick'>; label: string; note: string }[] = [
  { id: 'oncall', label: 'On-call', note: 'Emergencies and the first 30 minutes' },
  { id: 'tools', label: 'Your tools', note: 'Calculators you pin or open' },
  { id: 'practice', label: 'Keep practising', note: 'Operations due for a refresh' },
  { id: 'conference', label: 'Next congress', note: 'The next meeting on the calendar' },
  { id: 'cme', label: 'CME / CPD', note: 'Hours left and conferences to log' },
];

/**
 * Edit mode for Home (simplified after owner feedback, 2026-12-10: "the editing
 * looks complicated"): tap tiles to add or remove them, switch cards on or
 * off. No reordering; new tiles go to the end.
 */
export function HomeEditor({ layout, quick, onDone }: { layout: HomeLayout; quick: string[]; onDone: () => void }) {
  const full = quick.length >= MAX_QUICK;
  const toggle = (id: string) => updateHomeLayout((l) => ({ quick: toggleTile(l.quick ?? DEFAULT_QUICK, id) }));
  const toggleCard = (card: HomeCard) =>
    updateHomeLayout((l) => ({ hidden: l.hidden.includes(card) ? l.hidden.filter((c) => c !== card) : [...l.hidden, card] }));

  return (
    <DashCard title="Edit Home" action={{ label: 'Done', onClick: onDone }}>
      <h3 className="text-[15px] font-medium text-ink">Shortcuts</h3>
      <p className="mb-3 mt-0.5 text-[13px] text-muted">
        Tap to add or remove. {quick.length} of {MAX_QUICK} chosen.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {TILES.map(({ id, label, Icon }) => {
          const on = quick.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              disabled={!on && full}
              onClick={() => toggle(id)}
              className={cn(
                'flex min-h-[52px] items-center gap-2.5 rounded-[12px] border px-3 text-left text-[14px] font-medium transition-colors disabled:opacity-40',
                on ? 'border-violet bg-violet/[0.14] text-ink' : 'border-line bg-navy text-muted hover:text-ink',
              )}
            >
              <span className={cn('text-[18px]', on ? 'text-violet-soft' : 'text-muted-2')}>
                <Icon />
              </span>
              <span className="flex-1">{label}</span>
              {on && <CheckIcon className="text-[15px] text-violet-soft" />}
            </button>
          );
        })}
      </div>
      {full && <p className="mt-2 text-[12px] text-muted">All {MAX_QUICK} places are used. Tap a chosen tile to free one.</p>}

      <h3 className="mt-6 text-[15px] font-medium text-ink">Under the shortcuts</h3>
      <ul className="mt-2 divide-y divide-line">
        {CARDS.map(({ id, label, note }) => {
          const shown = !layout.hidden.includes(id);
          return (
            <li key={id}>
              <button
                type="button"
                role="switch"
                aria-checked={shown}
                onClick={() => toggleCard(id)}
                className="flex min-h-[56px] w-full items-center gap-3 py-2 text-left"
              >
                <span className="flex-1">
                  <span className="block text-[14px] font-medium text-ink">{label}</span>
                  <span className="block text-[12px] text-muted">{note}</span>
                </span>
                <span className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', shown ? 'bg-violet-deep' : 'border border-muted-2/50 bg-steel')}>
                  <span
                    className={cn('absolute top-0.5 h-6 w-6 rounded-full transition-transform', shown ? 'translate-x-[22px] bg-white' : 'translate-x-0.5 bg-muted')}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setHomeLayout(DEFAULT_LAYOUT)}
          className="min-h-[44px] text-[13px] font-medium text-muted underline-offset-2 hover:text-ink hover:underline"
        >
          Reset to default
        </button>
        <button
          type="button"
          onClick={onDone}
          className="min-h-[44px] rounded-[10px] bg-violet-deep px-6 text-[14px] font-medium text-white transition-opacity hover:opacity-90"
        >
          Done
        </button>
      </div>
    </DashCard>
  );
}
