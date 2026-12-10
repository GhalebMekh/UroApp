import { Suspense, lazy, useEffect, useState } from 'react';
import { CitationNote } from '@/components/CitationNote';
import { cn } from '@/lib/cn';
import { CubeIcon } from '@/components/icons';
import { HeroChips, PageBody, PageHero } from '@/components/PageHero';
import { ProGate } from '@/components/ProGate';
import { useBackHandler } from '@/lib/backButton';
import {
  INSTRUMENT_GROUPS,
  instrumentsIn,
  type Instrument,
  type InstrumentGroup,
} from '@/data/instruments';

// three.js is only fetched when someone opens a model. Import nothing from
// instruments3d statically here, or three.js lands in the main bundle.
const InstrumentModelPanel = lazy(() => import('@/components/instruments3d/InstrumentViewer'));

export function InstrumentsScreen() {
  const [group, setGroup] = useState<InstrumentGroup>('cystoscope');
  const [viewing, setViewing] = useState<Instrument | null>(null);
  const meta = INSTRUMENT_GROUPS.find((g) => g.id === group)!;
  const items = instrumentsIn(group);

  return (
    <>
      <PageHero
        eyebrow="Instruments"
        title="Know the kit before the case"
        lede="Sizes, optics and energy sources for endoscopic urology. Manufacturer figures differ between makes and models, so confirm against the instrument in front of you."
      >
        <HeroChips
          value={group}
          onChange={setGroup}
          items={INSTRUMENT_GROUPS.map((g) => ({ id: g.id, label: g.label }))}
        />
      </PageHero>

      <PageBody>
        <p className="text-[13px] text-muted-2">{meta.blurb}</p>

        <div className="mt-6 space-y-5">
          {items.map((item) => (
            <section key={item.id} className="rounded-[16px] border border-line bg-navy-2 p-6">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-[20px] font-medium">{item.name}</h3>
                {item.model && (
                  <button
                    type="button"
                    onClick={() => setViewing(item)}
                    className="-mr-2 -mt-2 flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[10px] px-2 text-[14px] font-medium text-violet transition-colors hover:bg-steel"
                  >
                    <CubeIcon className="text-[18px]" />
                    View in 3D
                  </button>
                )}
              </div>
              <InstrumentDetails item={item} />
            </section>
          ))}
        </div>
      </PageBody>

      {viewing && <ModelSheet item={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}

/** The cited card body: summary, specs, uses, pitfalls and the source line. */
function InstrumentDetails({ item }: { item: Instrument }) {
  return (
    <>
      <p className="mt-2 text-[14px] text-muted">{item.summary}</p>

      <dl className="mt-4 space-y-2">
        {item.specs.map((s) => (
          <div
            key={s.label}
            className="flex flex-col gap-0.5 rounded-[10px] border border-line bg-navy px-3 py-2.5 sm:flex-row sm:items-baseline sm:gap-3"
          >
            <dt className="shrink-0 text-[12px] font-medium text-muted-2 sm:min-w-[168px]">{s.label}</dt>
            <dd className="font-mono text-[13px] text-ink">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5">
        <div className="mb-2 text-[12px] font-medium text-teal">Used for</div>
        <ul className="space-y-1.5">
          {item.uses.map((u) => (
            <li key={u} className="flex gap-2.5 text-[13px] text-muted">
              <span aria-hidden="true" className="text-muted-2">
                &middot;
              </span>
              <span>{u}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5">
        <div className="mb-2 text-[12px] font-medium text-amber">Watch out</div>
        <ul className="space-y-1.5">
          {item.pitfalls.map((p) => (
            <li key={p} className="flex gap-2.5 text-[13px] text-muted">
              <span aria-hidden="true" className="text-amber">
                &middot;
              </span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </div>

      <CitationNote citation={item.citation} />
    </>
  );
}

/**
 * Full-screen sheet: the instrument in 3D (Pro), its parts, then the same
 * cited details as the card underneath. Only one sheet, so only one WebGL
 * context, is ever open.
 */
function ModelSheet({ item, onClose }: { item: Instrument; onClose: () => void }) {
  useBackHandler(onClose);
  const views = [{ model: item.model!, label: item.modelLabel ?? 'Model' }, ...(item.moreModels ?? [])];
  const [modelId, setModelId] = useState(views[0]!.model);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${item.name} in 3D`}
      className="fixed inset-0 z-[60] overflow-y-auto bg-navy pb-[max(24px,env(safe-area-inset-bottom))]"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-navy px-4 pb-2 pt-[max(12px,env(safe-area-inset-top))]">
        <h2 className="min-w-0 truncate font-display text-[18px] font-medium">{item.name}</h2>
        <button type="button" onClick={onClose} className="min-h-[44px] shrink-0 px-2 text-[14px] font-medium text-violet">
          Close
        </button>
      </div>

      <div className="mx-auto max-w-wrap px-4 pt-4">
        {views.length > 1 && (
          <div role="tablist" aria-label="Models" className="mb-3 flex gap-2">
            {views.map((v) => (
              <button
                key={v.model}
                type="button"
                role="tab"
                aria-selected={v.model === modelId}
                onClick={() => setModelId(v.model)}
                className={cn(
                  'min-h-[44px] rounded-[10px] border px-4 text-[14px] font-medium transition-colors',
                  v.model === modelId ? 'border-violet bg-violet-deep text-white' : 'border-line bg-navy-2 text-muted hover:bg-steel',
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}
        <ProGate feature="models3d" inline>
          <Suspense
            fallback={
              <div className="grid h-[min(56dvh,480px)] place-items-center rounded-[16px] border border-line bg-navy-2 text-[13px] text-muted-2">
                Loading the model
              </div>
            }
          >
            <InstrumentModelPanel key={modelId} modelId={modelId} />
          </Suspense>
        </ProGate>

        <section className="mt-4 rounded-[16px] border border-line bg-navy-2 p-6">
          <InstrumentDetails item={item} />
        </section>
      </div>
    </div>
  );
}
