import { useEffect, useState } from 'react';
import {
  GUIDELINES,
  guidelineCategory,
  type Guideline,
  type GuidelineCategory,
} from '@/data/guidelines';
import { cn } from '@/lib/cn';
import { HeroTabs, PageBody, PageHero } from '@/components/PageHero';
import { ChevronRightIcon } from '@/components/icons';

const GROUPS: { category: GuidelineCategory; label: string; blurb: string; accent: string }[] = [
  {
    category: 'oncological',
    label: 'Oncological',
    blurb: 'Cancer diagnosis, staging, treatment and surveillance pathways.',
    accent: 'text-violet-soft',
  },
  {
    category: 'non-oncological',
    label: 'Non-oncological',
    blurb: 'Benign, functional, reconstructive and andrology pathways.',
    accent: 'text-teal',
  },
];

/**
 * One guideline as a collapsed row (title and condition only). Tapping opens
 * the quick algorithm, the society links and the detailed sections (owner
 * feedback 2026-12-09: the list was too open; collapse and let the user pick).
 */
function GuidelineCard({
  guideline,
  expanded,
  onToggle,
}: {
  guideline: Guideline;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-[16px] border border-line bg-navy-2">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex min-h-[64px] w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-steel"
      >
        <div className="min-w-0 flex-1">
          <h3 className="text-[16px] font-medium">{guideline.title}</h3>
          <p className="mt-1 text-[13px] text-muted">{guideline.condition}</p>
        </div>
        <ChevronRightIcon
          className={cn('shrink-0 text-[18px] text-muted-2 transition-transform duration-200', expanded && 'rotate-90')}
        />
      </button>

      {expanded && (
        <>
          <div className="border-t border-line px-5 py-4">
            <h4 className="mb-2 text-[13px] font-medium text-violet-soft">Quick algorithm</h4>
            <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-muted">
              {guideline.quickAlgorithm.trim()}
            </p>
          </div>

          {/* Source links: the societies' own guideline pages (no bundled PDFs —
              see the Guideline type). */}
          {(guideline.auaUrl || guideline.eauUrl) && (
            <div className="flex flex-wrap gap-2 border-t border-line px-5 py-3">
              {guideline.auaUrl && (
                <a
                  href={guideline.auaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] border border-line bg-navy px-3 py-1.5 text-[12px] font-medium text-violet-soft transition-colors hover:border-violet"
                >
                  AUA guideline ↗
                </a>
              )}
              {guideline.eauUrl && (
                <a
                  href={guideline.eauUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] border border-line bg-navy px-3 py-1.5 text-[12px] font-medium text-amber transition-colors hover:border-amber"
                >
                  EAU guideline ↗
                </a>
              )}
            </div>
          )}

          <div className="border-t border-line">
            {guideline.sections.map((section, sectionIdx) => (
              <div
                key={section.title}
                className={cn('px-5 py-5', sectionIdx < guideline.sections.length - 1 && 'border-b border-line')}
              >
                <h4 className="mb-4 text-[14px] font-medium text-violet-soft">{section.title}</h4>
                <div className="space-y-3">
                  {section.steps.map((step) => (
                    <div key={step.label} className="space-y-1.5">
                      <div className="text-[13px] font-medium text-ink">{step.label}</div>
                      <p className="text-[13px] leading-relaxed text-muted">{step.description}</p>
                      {step.source && (
                        <a
                          href={step.source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block text-[12px] font-medium text-violet transition-colors hover:text-violet-soft"
                        >
                          {step.source.label} ↗
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** `focusId` (from search) opens on that guideline: its tab, expanded, scrolled to. */
export function GuidelinesScreen({
  focusId,
  onFocusHandled,
}: {
  focusId?: string | null;
  onFocusHandled?: () => void;
}) {
  const focus = GUIDELINES.find((g) => g.id === focusId);
  const [category, setCategory] = useState<GuidelineCategory>(focus ? guidelineCategory(focus) : 'oncological');
  const [expanded, setExpanded] = useState<Record<string, boolean>>(focus ? { [focus.id]: true } : {});

  useEffect(() => {
    if (!focus) return;
    onFocusHandled?.();
    const t = window.setTimeout(
      () => document.getElementById(`guideline-${focus.id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
      50,
    );
    return () => window.clearTimeout(t);
  }, [focus, onFocusHandled]);

  function toggleGuideline(id: string) {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const group = GROUPS.find((g) => g.category === category)!;
  const entries = GUIDELINES.filter((g) => guidelineCategory(g) === category);

  return (
    <>
      <PageHero
        eyebrow="Clinical algorithms"
        title="Guidelines"
        lede="Diagnostic and management algorithms summarized from AUA and EAU guidelines. Tap a guideline to open its quick algorithm and detailed workup steps."
      >
        {/* Category toggle — both on one line; tap to reveal that group's guidelines. */}
        <HeroTabs
          className="max-w-md"
          value={category}
          onChange={setCategory}
          items={GROUPS.map((g) => ({
            id: g.category,
            label: g.label,
            count: GUIDELINES.filter((x) => guidelineCategory(x) === g.category).length,
          }))}
        />
      </PageHero>

      <PageBody narrow>
        <p className="text-[13px] text-muted-2">{group.blurb}</p>

        <div className="space-y-3">
          {entries.map((guideline) => (
            <div key={guideline.id} id={`guideline-${guideline.id}`} className="scroll-mt-24">
              <GuidelineCard
                guideline={guideline}
                expanded={!!expanded[guideline.id]}
                onToggle={() => toggleGuideline(guideline.id)}
              />
            </div>
          ))}
        </div>

        {/* Footer note */}
        <div className="rounded-[12px] border border-line bg-navy px-5 py-4">
          <p className="text-[12px] text-muted">
            Every recommendation is sourced to primary literature (AUA/EAU guidelines, peer-reviewed
            trials). Guidelines are summaries; clinical context, local protocols, and patient
            preference always guide decision-making.
          </p>
        </div>
      </PageBody>
    </>
  );
}
