import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { loadSignature, saveSignature } from '@/lib/wardSignature';

/** More → Ward updates: whether shared ward messages end with "Sent with UroApp". */
export function WardMessageSettings() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    void loadSignature().then(setOn);
  }, []);

  return (
    <section className="rounded-[16px] border border-line bg-navy-2 p-5">
      <h3 className="text-[15px] font-medium">Ward updates</h3>
      <p className="mb-3 mt-1 text-[13px] text-muted">End messages you share with “Sent with UroApp”, so colleagues can find the app.</p>
      <div role="radiogroup" aria-label="Sent with UroApp" className="flex gap-2">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            type="button"
            role="radio"
            aria-checked={on === v}
            onClick={() => {
              setOn(v);
              void saveSignature(v);
            }}
            className={cn(
              'min-h-[44px] flex-1 rounded-[10px] border px-3 text-[13px] font-medium transition-colors',
              on === v ? 'border-violet bg-violet/[0.16] text-ink' : 'border-line bg-navy text-muted hover:text-ink',
            )}
          >
            {v ? 'On' : 'Off'}
          </button>
        ))}
      </div>
    </section>
  );
}
