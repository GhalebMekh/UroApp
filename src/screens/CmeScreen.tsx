import { useEffect, useMemo, useRef, useState } from 'react';
import { DateInput } from '@/components/DateInput';
import { cn } from '@/lib/cn';
import { getJSON, setJSON } from '@/lib/storage';
import { escapeHtml, printDocument, saveDocument, saveFile } from '@/lib/print';
import { todayISO } from '@/lib/date';
import { useAccount } from '@/lib/accountContext';
import { profileByline } from '@/lib/profile';
import { PageBody, PageHero } from '@/components/PageHero';
import {
  CME_ACTIVITIES_KEY as ACT_KEY,
  CME_TARGET_KEY as TARGET_KEY,
  CME_TYPE_LABEL,
  cmeReminder,
  inCycle,
  normalizeActivity,
  normalizeTarget,
  summarise,
  toCsv,
  type CmeActivity,
  type CmeTarget,
  type CmeType,
} from '@/lib/cme';
import { dueForLogging, loadAttending, saveAttending, setStatus, type AttendingConference } from '@/lib/cmeConferences';
import { formatSpan } from '@/lib/conferenceDates';
import { compressImage, deleteCertificate, loadCertificates, saveCertificate } from '@/lib/cmeCertificates';
import { useBackHandler } from '@/lib/backButton';

const inputCls =
  'w-full rounded-[10px] border border-line bg-navy px-3 py-3 text-[13px] text-ink outline-none focus:border-violet';

function Label({ children }: { children: React.ReactNode }) {
  return <span className="mb-2 block text-[13px] font-medium text-muted">{children}</span>;
}

/** CME / CPD tracker. */
export function CmeScreen() {
  const [activities, setActivities] = useState<CmeActivity[]>([]);
  const [target, setTarget] = useState<CmeTarget>({ hours: 0, cycleStart: '', cycleEnd: '' });
  const [loaded, setLoaded] = useState(false);
  const [printError, setPrintError] = useState(false);
  const byline = profileByline(useAccount().profile);

  // form
  const [date, setDate] = useState(todayISO());
  const [title, setTitle] = useState('');
  const [provider, setProvider] = useState('');
  const [hours, setHours] = useState('');
  const [type, setType] = useState<CmeType>('conference');
  const [accredited, setAccredited] = useState(true);
  const [reference, setReference] = useState('');
  const [pendingCert, setPendingCert] = useState<string | null>(null);

  // certificate photos (this device only), keyed by activity id
  const [certs, setCerts] = useState<Record<string, string>>({});
  const [viewing, setViewing] = useState<CmeActivity | null>(null);
  const [certError, setCertError] = useState(false);
  useBackHandler(() => setViewing(null), viewing !== null);
  const formFile = useRef<HTMLInputElement>(null);
  const rowFile = useRef<HTMLInputElement>(null);
  const rowTarget = useRef<string | null>(null);

  // conferences marked "I'm attending" that have ended
  const [attending, setAttending] = useState<AttendingConference[]>([]);
  const [loggingConf, setLoggingConf] = useState<string | null>(null);
  const formRef = useRef<HTMLElement>(null);
  const hoursRef = useRef<HTMLInputElement>(null);
  const today = useMemo(() => todayISO(), []);

  useEffect(() => {
    Promise.all([getJSON<unknown>(ACT_KEY, []), getJSON<unknown>(TARGET_KEY, null)]).then(([a, t]) => {
      const list = Array.isArray(a) ? a.map(normalizeActivity).filter((x): x is CmeActivity => x !== null) : [];
      setActivities(list);
      setTarget(normalizeTarget(t));
      setLoaded(true);
      void loadCertificates(list.map((x) => x.id)).then(setCerts);
    });
    void loadAttending().then(setAttending);
  }, []);

  const dueConfs = useMemo(() => dueForLogging(attending, today), [attending, today]);

  function updateConf(id: string, status: AttendingConference['status']) {
    const next = setStatus(attending, id, status);
    setAttending(next);
    void saveAttending(next);
  }

  /** Fill the form from an attended conference; hours are left for the user. */
  function startLogging(c: AttendingConference) {
    setLoggingConf(c.id);
    setTitle(c.fullName === c.name ? c.name : `${c.name}: ${c.fullName}`);
    setProvider(c.organisation);
    setDate(c.startDate <= today ? c.startDate : today);
    setType('conference');
    setAccredited(true);
    setHours('');
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => hoursRef.current?.focus(), 350);
  }

  /** Compress a picked photo; null (with a message) when it can't be read. */
  async function readPhoto(input: HTMLInputElement): Promise<string | null> {
    const file = input.files?.[0];
    input.value = ''; // allow picking the same file again
    if (!file) return null;
    try {
      setCertError(false);
      return await compressImage(file);
    } catch {
      setCertError(true);
      return null;
    }
  }

  async function attachToRow(input: HTMLInputElement) {
    const id = rowTarget.current;
    const url = await readPhoto(input);
    if (!id || !url) return;
    await saveCertificate(id, url);
    setCerts((c) => ({ ...c, [id]: url }));
  }

  function removeCert(id: string) {
    void deleteCertificate(id);
    setCerts((c) => {
      const next = { ...c };
      delete next[id];
      return next;
    });
    setViewing(null);
  }

  function removeActivity(id: string) {
    saveActivities(activities.filter((x) => x.id !== id));
    if (certs[id]) removeCert(id);
  }

  const saveActivities = (next: CmeActivity[]) => {
    const sorted = [...next].sort((x, y) => y.date.localeCompare(x.date));
    setActivities(sorted);
    void setJSON(ACT_KEY, sorted);
  };
  const saveTarget = (patch: Partial<CmeTarget>) => {
    const next = { ...target, ...patch };
    setTarget(next);
    void setJSON(TARGET_KEY, next);
  };

  const h = Number.parseFloat(hours);
  const canAdd = title.trim() !== '' && date !== '' && Number.isFinite(h) && h > 0;

  function add() {
    if (!canAdd) return;
    const id = crypto.randomUUID();
    saveActivities([
      ...activities,
      { id, date, title: title.trim(), provider: provider.trim(), hours: h, type, accredited, reference: reference.trim() },
    ]);
    if (pendingCert) {
      const url = pendingCert;
      void saveCertificate(id, url);
      setCerts((c) => ({ ...c, [id]: url }));
    }
    setTitle('');
    setProvider('');
    setHours('');
    setReference('');
    setPendingCert(null);
    if (loggingConf) {
      updateConf(loggingConf, 'logged');
      setLoggingConf(null);
      setDate(today);
    }
  }

  function exportCsv() {
    const csv = toCsv(activities, target, (id) => id in certs);
    setPrintError(!saveFile(`cpd-record-${todayISO()}`, 'csv', 'text/csv', csv));
  }

  const summary = useMemo(() => summarise(activities, target), [activities, target]);
  const reminder = useMemo(() => cmeReminder(activities, target, today), [activities, target, today]);
  const cycleSet = Boolean(target.cycleStart || target.cycleEnd);

  function body(): string {
    const rows = activities
      .filter((a) => inCycle(a, target))
      .map(
        (a) =>
          `<tr><td>${escapeHtml(a.date)}</td><td>${escapeHtml(a.title)}</td><td>${escapeHtml(a.provider)}</td>` +
          `<td>${escapeHtml(CME_TYPE_LABEL[a.type])}</td><td>${a.hours}</td><td>${a.accredited ? 'Yes' : 'No'}</td>` +
          `<td>${escapeHtml(a.reference)}</td></tr>`,
      )
      .join('');
    // Certificates follow the table, one per page, in the same order.
    const certPages = activities
      .filter((a) => inCycle(a, target) && certs[a.id])
      .map(
        (a) =>
          `<div class="cert"><h2>${escapeHtml(a.title)}</h2><p class="sub">${escapeHtml(a.date)} · ${a.hours} h` +
          `${a.reference ? ` · ${escapeHtml(a.reference)}` : ''}</p><img src="${certs[a.id]}" alt=""></div>`,
      )
      .join('');
    const cycle = cycleSet ? `${target.cycleStart || '…'} to ${target.cycleEnd || '…'}` : 'all dates';
    return (
      `<h1>CME / CPD record</h1>` +
      (byline ? `<p class="sub">${escapeHtml(byline)}</p>` : '') +
      `<p class="sub">Cycle: ${escapeHtml(cycle)} · generated ${escapeHtml(new Date().toLocaleDateString('en-GB'))}</p>` +
      `<div class="stats"><span>Total hours <b>${summary.total}</b></span><span>Accredited <b>${summary.accredited}</b></span>` +
      (target.hours > 0 ? `<span>Target <b>${target.hours}</b></span><span>Remaining <b>${summary.remaining}</b></span>` : '') +
      `</div>` +
      `<table><thead><tr><th>Date</th><th>Activity</th><th>Provider</th><th>Type</th><th>Hours</th><th>Accredited</th><th>Reference</th></tr></thead>` +
      `<tbody>${rows || '<tr><td colspan="7">No activities in this cycle.</td></tr>'}</tbody></table>` +
      `<div class="note">Self-reported record. Keep the original certificates; ` +
      `check credit rules with your licensing body.</div>` +
      certPages
    );
  }
  const CERT_CSS =
    '.cert { page-break-before: always; } .cert img { display: block; max-width: 100%; max-height: 240mm; margin-top: 8px; border: 1px solid #ddd; }';

  return (
    <>
      <PageHero
        eyebrow="CME / CPD"
        title="Your CPD hours"
        lede="Log each activity as you go, and the record is ready when your licence renewal comes round. Set the hours and cycle your licensing body requires; the app doesn't assume them."
      />
      <PageBody>
        {reminder && (
          <div
            role="status"
            className={cn(
              'mb-5 rounded-[16px] border px-5 py-4 text-[13px]',
              reminder.daysLeft < 0 ? 'border-crimson/50 bg-crimson/[0.10]' : 'border-amber/50 bg-amber/[0.10]',
            )}
          >
            <div className="font-medium text-ink">
              {reminder.daysLeft < 0
                ? `Your cycle ended ${-reminder.daysLeft} day${reminder.daysLeft === -1 ? '' : 's'} ago, ${reminder.remaining} h short.`
                : reminder.daysLeft === 0
                  ? `Your cycle ends today, ${reminder.remaining} h to go.`
                  : `${reminder.remaining} h to go, ${reminder.daysLeft} day${reminder.daysLeft === 1 ? '' : 's'} left in this cycle.`}
            </div>
            <div className="mt-0.5 text-muted">
              {reminder.perMonth !== null
                ? `That's about ${reminder.perMonth} h a month. Check your licensing body's rules for late or carried-over hours.`
                : "Check with your licensing body, then set the new cycle's dates and target above."}
            </div>
          </div>
        )}

        {dueConfs.map((c) => (
          <div key={c.id} className="mb-5 flex flex-wrap items-center gap-3 rounded-[16px] border border-violet/50 bg-violet/[0.10] px-5 py-4">
            <div className="min-w-0 flex-1 text-[13px]">
              <div className="font-medium text-ink">You attended {c.name}. Log it?</div>
              <div className="mt-0.5 text-muted">
                {formatSpan(c.startDate, c.endDate)} · {c.organisation}. Enter the hours from your certificate.
              </div>
            </div>
            <button
              type="button"
              onClick={() => startLogging(c)}
              className="min-h-[44px] rounded-[10px] bg-violet-deep px-4 text-[13px] font-medium text-white hover:bg-violet-press"
            >
              Log it
            </button>
            <button
              type="button"
              onClick={() => updateConf(c.id, 'dismissed')}
              className="min-h-[44px] rounded-[10px] border border-line px-3 text-[13px] font-medium text-muted hover:text-ink"
            >
              Not now
            </button>
          </div>
        ))}

        {/* Progress */}
        <section className="rounded-[20px] border border-line bg-navy-2 p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block">
              <Label>Hours required</Label>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                value={target.hours || ''}
                onChange={(e) => saveTarget({ hours: Math.max(0, Number.parseFloat(e.target.value) || 0) })}
                placeholder="e.g. per your licensing body"
                className={inputCls}
              />
            </label>
            <label className="block">
              <Label>Cycle start</Label>
              <DateInput value={target.cycleStart} onChange={(v) => saveTarget({ cycleStart: v })} className={inputCls} />
            </label>
            <label className="block">
              <Label>Cycle end</Label>
              <DateInput value={target.cycleEnd} onChange={(v) => saveTarget({ cycleEnd: v })} className={inputCls} />
            </label>
          </div>

          <div className="mt-5 flex flex-wrap items-baseline gap-x-6 gap-y-1">
            <div className="font-display text-[36px] font-medium text-ink">
              {summary.total}
              <span className="ml-1.5 font-sans text-[14px] text-muted-2">{target.hours > 0 ? `of ${target.hours} h` : 'hours'}</span>
            </div>
            <div className="text-[13px] text-muted">{summary.accredited} h accredited</div>
            {summary.remaining !== null && (
              <div className={cn('text-[13px] font-medium', summary.remaining === 0 ? 'text-teal' : 'text-amber')}>
                {summary.remaining === 0 ? 'Target met' : `${summary.remaining} h to go`}
              </div>
            )}
          </div>
          {summary.percent !== null && (
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-steel" role="progressbar" aria-valuenow={summary.percent} aria-valuemin={0} aria-valuemax={100}>
              <div className={cn('h-full rounded-full', summary.percent >= 100 ? 'bg-teal' : 'bg-violet-deep')} style={{ width: `${summary.percent}%` }} />
            </div>
          )}
          {Object.keys(summary.byType).length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {(Object.entries(summary.byType) as [CmeType, number][]).map(([t, v]) => (
                <span key={t} className="rounded-[8px] border border-line bg-navy px-2.5 py-1 text-[12px] text-muted">
                  {CME_TYPE_LABEL[t]} <span className="font-mono text-ink">{v} h</span>
                </span>
              ))}
            </div>
          )}
          {!cycleSet && <p className="mt-3 text-[12px] text-muted-2">No cycle dates set, so every activity counts.</p>}
        </section>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[360px_1fr]">
          <section ref={formRef} className="scroll-mt-24 space-y-3.5 rounded-[20px] border border-line bg-navy-2 p-6">
            <h3 className="font-display text-[18px] font-medium">Log an activity</h3>
            <label className="block">
              <Label>Date</Label>
              <DateInput value={date} max={todayISO()} onChange={(v) => setDate(v)} className={inputCls} />
            </label>
            <label className="block">
              <Label>Activity</Label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. SUA annual meeting" className={inputCls} />
            </label>
            <label className="block">
              <Label>Provider</Label>
              <input value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="e.g. Saudi Urological Association" className={inputCls} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <Label>Credit hours</Label>
                <input ref={hoursRef} type="number" inputMode="decimal" min="0" step="0.5" value={hours} onChange={(e) => setHours(e.target.value)} placeholder="e.g. 6" className={inputCls} />
              </label>
              <label className="block">
                <Label>Type</Label>
                <select value={type} onChange={(e) => setType(e.target.value as CmeType)} className={inputCls}>
                  {(Object.keys(CME_TYPE_LABEL) as CmeType[]).map((t) => (
                    <option key={t} value={t}>
                      {CME_TYPE_LABEL[t]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button
              type="button"
              aria-pressed={accredited}
              onClick={() => setAccredited((v) => !v)}
              className={cn(
                'min-h-[44px] w-full rounded-[10px] border px-3 text-[13px] font-medium transition-colors',
                accredited ? 'border-teal bg-teal/[0.14] text-teal' : 'border-line bg-navy text-muted',
              )}
            >
              {accredited ? 'Accredited activity' : 'Not accredited'}
            </button>
            <label className="block">
              <Label>Accreditation no. / certificate ref (optional)</Label>
              <input value={reference} onChange={(e) => setReference(e.target.value)} className={inputCls} />
            </label>
            <div>
              <Label>Certificate (optional)</Label>
              <input
                ref={formFile}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void readPhoto(e.currentTarget).then((u) => u && setPendingCert(u))}
              />
              {pendingCert ? (
                <div className="flex items-center gap-3">
                  <img src={pendingCert} alt="Certificate to attach" className="h-14 w-14 rounded-[8px] border border-line object-cover" />
                  <button type="button" onClick={() => setPendingCert(null)} className="min-h-[44px] text-[13px] text-muted hover:text-crimson">
                    Remove photo
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => formFile.current?.click()}
                  className="min-h-[44px] w-full rounded-[10px] border border-dashed border-line bg-navy px-3 text-[13px] font-medium text-muted hover:border-violet hover:text-ink"
                >
                  Add a photo of the certificate
                </button>
              )}
              <p className="mt-1.5 text-[12px] text-muted-2">Photos stay on this device and are not synced.</p>
            </div>
            <button
              type="button"
              onClick={add}
              disabled={!canAdd}
              className="w-full rounded-[10px] bg-violet-deep py-3 text-[14px] font-medium text-white transition hover:bg-violet-press disabled:opacity-40"
            >
              Add activity
            </button>
          </section>

          <section>
            {activities.length > 0 && (
              <div className="mb-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setPrintError(!printDocument('CME / CPD record', body(), CERT_CSS))}
                  className="min-h-[44px] flex-1 rounded-[10px] border border-line bg-navy-2 py-2.5 text-[13px] font-medium text-ink hover:border-violet"
                >
                  Print record
                </button>
                <button
                  type="button"
                  onClick={() => setPrintError(!saveDocument('CME / CPD record', body(), CERT_CSS, `cpd-record-${todayISO()}`))}
                  className="min-h-[44px] flex-1 rounded-[10px] border border-line bg-navy-2 py-2.5 text-[13px] font-medium text-ink hover:border-teal"
                >
                  Save record
                </button>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="min-h-[44px] flex-1 rounded-[10px] border border-line bg-navy-2 py-2.5 text-[13px] font-medium text-ink hover:border-teal"
                >
                  Spreadsheet
                </button>
              </div>
            )}
            {certError && (
              <p className="mb-4 rounded-[10px] border border-crimson/50 bg-crimson/[0.10] px-4 py-3 text-[12px] text-muted">
                That file couldn't be read as a photo. Try a JPEG or PNG, or a screenshot of the certificate.
              </p>
            )}
            <input ref={rowFile} type="file" accept="image/*" className="hidden" onChange={(e) => void attachToRow(e.currentTarget)} />
            {printError && (
              <p className="mb-4 rounded-[10px] border border-crimson/50 bg-crimson/[0.10] px-4 py-3 text-[12px] text-muted">
                Printing was blocked. Use Save record instead.
              </p>
            )}
            <div className="space-y-2.5">
              {!loaded ? (
                <p className="text-[13px] text-muted-2">Loading…</p>
              ) : activities.length === 0 ? (
                <div className="rounded-[16px] border border-line bg-navy-2 p-6 text-center text-[14px] text-muted">
                  No activities yet.
                </div>
              ) : (
                activities.map((a) => {
                  const counted = inCycle(a, target);
                  return (
                    <article key={a.id} className={cn('flex items-center gap-3 rounded-[14px] border border-line bg-navy-2 p-4', !counted && 'opacity-50')}>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[14px] font-medium">{a.title}</div>
                        <div className="mt-0.5 text-[12px] text-muted-2">
                          {a.date} · {CME_TYPE_LABEL[a.type]}
                          {a.provider && ` · ${a.provider}`}
                          {!counted && ' · outside this cycle'}
                        </div>
                      </div>
                      <span className={cn('shrink-0 font-mono text-[14px]', a.accredited ? 'text-teal' : 'text-muted')}>{a.hours} h</span>
                      {certs[a.id] ? (
                        <button
                          type="button"
                          onClick={() => setViewing(a)}
                          aria-label={`View certificate for ${a.title}`}
                          className="h-11 w-11 shrink-0 overflow-hidden rounded-[8px] border border-line hover:border-violet"
                        >
                          <img src={certs[a.id]} alt="" className="h-full w-full object-cover" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            rowTarget.current = a.id;
                            rowFile.current?.click();
                          }}
                          aria-label={`Add certificate for ${a.title}`}
                          title="Add certificate"
                          className="grid h-11 w-11 shrink-0 place-items-center rounded-[8px] border border-dashed border-line text-[18px] text-muted-2 hover:border-violet hover:text-ink"
                        >
                          +
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeActivity(a.id)}
                        aria-label={`Delete ${a.title}`}
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-[8px] border border-line text-muted-2 hover:border-crimson hover:text-crimson"
                      >
                        ✕
                      </button>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </PageBody>

      {viewing && certs[viewing.id] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Certificate for ${viewing.title}`}
          className="fixed inset-0 z-[90] flex flex-col bg-navy/95 px-safe-4 pb-safe pt-safe"
          onClick={() => setViewing(null)}
        >
          <div className="flex items-center gap-3 py-3" onClick={(e) => e.stopPropagation()}>
            <div className="min-w-0 flex-1 truncate text-[14px] font-medium">{viewing.title}</div>
            <button
              type="button"
              onClick={() => removeCert(viewing.id)}
              className="min-h-[44px] rounded-[10px] border border-line px-3 text-[13px] font-medium text-muted hover:border-crimson hover:text-crimson"
            >
              Remove
            </button>
            <button
              type="button"
              onClick={() => setViewing(null)}
              className="min-h-[44px] rounded-[10px] bg-violet-deep px-4 text-[13px] font-medium text-white"
            >
              Done
            </button>
          </div>
          <img src={certs[viewing.id]} alt={`Certificate for ${viewing.title}`} className="min-h-0 flex-1 object-contain" />
        </div>
      )}
    </>
  );
}
