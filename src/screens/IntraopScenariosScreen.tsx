import { useState } from 'react';
import { SCENARIOS, type Scenario } from '@/data/scenarios';
import { cn } from '@/lib/cn';
import { PageBody, PageHero } from '@/components/PageHero';
import { TrainingTabs, type TrainingScreen } from '@/components/TrainingTabs';

type Status = 'playing' | 'failed' | 'complete';

type Level = 'core' | 'advanced';
const levelOf = (s: Scenario): Level => s.level ?? 'core';
const LEVELS: { id: Level; label: string; hint: string }[] = [
  { id: 'core', label: 'Core', hint: 'One key decision at a time' },
  { id: 'advanced', label: 'Advanced', hint: 'Complications that lead into each other' },
];

export function IntraopScenariosScreen({ onSwitch }: { onSwitch?: (s: TrainingScreen) => void } = {}) {
  const [level, setLevel] = useState<Level>('core');
  const inLevel = SCENARIOS.filter((s) => levelOf(s) === level);
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0]?.id ?? '');
  const scenario: Scenario | undefined =
    inLevel.find((s) => s.id === scenarioId) ?? inLevel[0] ?? SCENARIOS[0];

  function selectLevel(l: Level) {
    setLevel(l);
    selectScenario(SCENARIOS.find((s) => levelOf(s) === l)?.id ?? '');
  }

  const [nodeIndex, setNodeIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [missteps, setMissteps] = useState(0);
  const [status, setStatus] = useState<Status>('playing');

  if (!scenario) return null;
  const node = scenario.nodes[nodeIndex];
  const lastNode = nodeIndex === scenario.nodes.length - 1;

  function restart() {
    setNodeIndex(0);
    setSelected(null);
    setMissteps(0);
    setStatus('playing');
  }

  function selectScenario(id: string) {
    setScenarioId(id);
    setNodeIndex(0);
    setSelected(null);
    setMissteps(0);
    setStatus('playing');
  }

  function choose(i: number) {
    if (selected !== null || !node) return;
    const choice = node.choices[i];
    if (!choice) return;
    setSelected(i);
    if (!choice.correct) setMissteps((m) => m + 1);
    if (choice.terminal) setStatus('failed');
  }

  function advance() {
    if (lastNode) {
      setStatus('complete');
    } else {
      setNodeIndex((n) => n + 1);
      setSelected(null);
    }
  }

  const field =
    'min-h-[44px] w-full rounded-[10px] border border-line bg-navy px-3 py-3 text-[14px] text-ink outline-none focus:border-violet';

  const chosen = selected !== null && node ? node.choices[selected] : null;

  return (
    <>
      <PageHero
        eyebrow="OR training"
        title="Intra-op scenarios"
        lede="Work a case decision by decision. Each turn shows the situation; choose the next move and see the consequence. The preferred action is drawn from the cited guideline, and a poor choice can end the case."
      >
        <TrainingTabs value="scenarios" onSwitch={onSwitch} />
      </PageHero>
      <PageBody narrow>

        {/* Difficulty groups */}
        <div role="tablist" aria-label="Difficulty" className="flex gap-2">
          {LEVELS.map((l) => {
            const count = SCENARIOS.filter((s) => levelOf(s) === l.id).length;
            const active = level === l.id;
            return (
              <button
                key={l.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectLevel(l.id)}
                className={cn(
                  'min-h-[44px] flex-1 rounded-[10px] border px-3 py-2 text-left transition-colors',
                  active ? 'border-violet bg-violet/[0.14]' : 'border-line bg-navy-2 hover:border-violet/60',
                )}
              >
                <span className={cn('block text-[14px] font-medium', active ? 'text-ink' : 'text-muted')}>
                  {l.label} <span className="font-mono text-[12px] text-muted-2">{count}</span>
                </span>
                <span className="block text-[12px] text-muted-2">{l.hint}</span>
              </button>
            );
          })}
        </div>

        {inLevel.length > 1 && (
          <label className="block">
            <span className="mb-2 block text-[13px] font-medium text-muted">Case</span>
            <select value={scenario.id} onChange={(e) => selectScenario(e.target.value)} className={field}>
              {inLevel.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </label>
        )}

        {/* Case vignette */}
        <div className="rounded-[14px] border border-line bg-navy-2 p-5">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <DifficultyBadge level={levelOf(scenario)} />
            <span className="font-mono text-[12px] text-muted-2">{scenario.nodes.length} decisions</span>
          </div>
          <div className="mb-1.5 text-[12px] font-medium text-violet-soft">
            {scenario.title}
          </div>
          <p className="text-[13px] leading-relaxed text-muted">{scenario.vignette}</p>
        </div>

        {status === 'complete' ? (
          <div className="space-y-4">
            <div className="rounded-[16px] border border-teal/50 bg-teal/[0.10] p-5">
              <div className="mb-1 text-[12px] font-medium text-teal">
                Case completed
              </div>
              <p className="text-[13px] text-muted">
                You worked the case to the end{' '}
                {missteps === 0 ? (
                  <span className="font-medium text-teal">with no missteps.</span>
                ) : (
                  <>
                    with{' '}
                    <span className="font-medium text-amber">
                      {missteps} misstep{missteps === 1 ? '' : 's'}
                    </span>{' '}
                    along the way.
                  </>
                )}
              </p>
            </div>
            <button type="button" onClick={restart} className={primaryBtn}>
              Restart scenario
            </button>
          </div>
        ) : status === 'failed' ? (
          <div className="space-y-4">
            {chosen && <OutcomeCard tone="bad" text={chosen.outcome} />}
            {node && <SourceLine label={node.source.label} url={node.source.url} />}
            <button type="button" onClick={restart} className={primaryBtn}>
              Restart scenario
            </button>
          </div>
        ) : (
          node && (
            <div className="space-y-4">
              <div className="text-[12px] font-medium text-muted-2">
                Decision {nodeIndex + 1} of {scenario.nodes.length}
              </div>

              <div className="rounded-[16px] border border-line bg-navy-2 p-5">
                <p className="mb-3 text-[13px] leading-relaxed text-ink">{node.situation}</p>
                <p className="text-[14px] font-medium text-violet-soft">{node.question}</p>
              </div>

              <div className="space-y-2.5">
                {node.choices.map((c, i) => {
                  const isChosen = selected === i;
                  return (
                    <button
                      key={c.text}
                      type="button"
                      onClick={() => choose(i)}
                      disabled={selected !== null}
                      className={cn(
                        'flex min-h-[44px] w-full items-start gap-2 rounded-[10px] border px-3 py-2.5 text-left text-[13px] transition-colors',
                        selected === null
                          ? 'border-line bg-navy-2 text-muted hover:border-violet hover:text-ink'
                          : isChosen
                            ? c.correct
                              ? 'border-teal/60 bg-teal/[0.10] text-ink'
                              : 'border-crimson/60 bg-crimson/[0.10] text-ink'
                            : 'border-line bg-navy-2 text-muted-2 opacity-60',
                      )}
                    >
                      {selected !== null && isChosen && (
                        <span className={cn('font-medium', c.correct ? 'text-teal' : 'text-crimson')}>
                          {c.correct ? '✓' : '✗'}
                        </span>
                      )}
                      <span>{c.text}</span>
                    </button>
                  );
                })}
              </div>

              {chosen && (
                <>
                  <OutcomeCard tone={chosen.correct ? 'good' : 'warn'} text={chosen.outcome} />
                  <SourceLine label={node.source.label} url={node.source.url} />
                  {chosen.correct ? (
                    <button type="button" onClick={advance} className={primaryBtn}>
                      {lastNode ? 'Finish case' : 'Continue'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelected(null)}
                      className="min-h-[44px] w-full rounded-[10px] border border-line bg-navy-2 py-3 text-[14px] font-medium text-ink transition-colors hover:border-violet"
                    >
                      Try again
                    </button>
                  )}
                </>
              )}
            </div>
          )
        )}

        <p className="text-[12px] text-muted-2">
          Education and decision support only: a teaching case, not a substitute for supervised
          operating or the treating team’s judgment. Guideline-preferred actions are summarised from
          the cited source.
        </p>
      </PageBody>
    </>
  );
}

const primaryBtn =
  'min-h-[44px] w-full rounded-[10px] bg-violet-deep py-3 text-[14px] font-medium text-white transition-opacity hover:opacity-90';

/** Difficulty label — violet shades only; teal/amber/crimson stay reserved for risk (CLAUDE.md). */
function DifficultyBadge({ level }: { level: Level }) {
  return level === 'advanced' ? (
    <span className="rounded-full bg-violet-deep px-2.5 py-0.5 text-[12px] font-medium text-white">
      Advanced
    </span>
  ) : (
    <span className="rounded-full border border-violet/50 px-2.5 py-0.5 text-[12px] font-medium text-violet-soft">
      Core
    </span>
  );
}

function OutcomeCard({ tone, text }: { tone: 'good' | 'warn' | 'bad'; text: string }) {
  const styles: Record<typeof tone, string> = {
    good: 'border-teal/50 bg-teal/[0.10]',
    warn: 'border-amber/50 bg-amber/[0.10]',
    bad: 'border-crimson/50 bg-crimson/[0.10]',
  };
  return (
    <div className={cn('rounded-[12px] border px-4 py-3', styles[tone])}>
      <p className="text-[13px] leading-relaxed text-muted">{text}</p>
    </div>
  );
}

function SourceLine({ label, url }: { label: string; url: string }) {
  return (
    <p className="text-[12px] text-muted-2">
      Source:{' '}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-violet hover:text-violet-soft"
      >
        {label} ↗
      </a>
    </p>
  );
}
