import { ACCENTS, setAccent, useAccent } from '@/lib/accent';
import { cn } from '@/lib/cn';
import { THEMES, setTheme, useTheme } from '@/lib/theme';

const choice = (on: boolean) =>
  cn(
    'flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[10px] border px-3 text-[13px] font-medium transition-colors',
    on ? 'border-violet bg-violet/[0.16] text-ink' : 'border-line bg-navy text-muted hover:text-ink',
  );

/** More → Appearance: light or dark, and the accent colour. Risk colours never change. */
export function AccentSettings() {
  const accent = useAccent();
  const theme = useTheme();
  return (
    <section className="rounded-[16px] border border-line bg-navy-2 p-5">
      <h3 className="mb-1 text-[15px] font-medium">Appearance</h3>
      <p className="mb-4 text-[13px] text-muted">
        Light or dark, and the accent colour for headers, buttons and selection. Risk colours stay the same.
      </p>
      <div role="radiogroup" aria-label="Theme" className="mb-2 flex gap-2">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={t.id === theme}
            onClick={() => setTheme(t.id)}
            className={choice(t.id === theme)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="radiogroup" aria-label="Accent colour" className="flex gap-2">
        {ACCENTS.map((a) => {
          const on = a.id === accent;
          return (
            <button
              key={a.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setAccent(a.id)}
              className={choice(on)}
            >
              <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: a.swatch }} />
              {a.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
