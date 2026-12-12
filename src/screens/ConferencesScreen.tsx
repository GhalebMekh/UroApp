import { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/cn';
import { loadAttending, saveAttending, toggleAttending, type AttendingConference } from '@/lib/cmeConferences';
import { isWorkshop, type Conference } from '@/data/conferences';
import { useConferenceFeed } from '@/lib/conferencesFeed';
import { HeroTabs, PageBody, PageHero } from '@/components/PageHero';
import { saveICS, type CalendarEvent } from '@/lib/ics';
import { todayISO } from '@/lib/date';
import { daysUntil, formatSpan, upcomingConferences } from '@/lib/conferenceDates';

function toEvent(c: Conference): CalendarEvent {
  return {
    uid: `${c.id}@uroapp`,
    startDate: c.startDate,
    endDate: c.endDate,
    title: `${c.name}: ${c.fullName}`,
    location: `${c.city}, ${c.country}`,
    url: c.url,
    description: `${c.organisation}. ${c.notes} More: ${c.url}`,
  };
}

export function ConferencesScreen() {
  const [exportError, setExportError] = useState(false);
  const [attending, setAttending] = useState<AttendingConference[]>([]);

  useEffect(() => {
    void loadAttending().then(setAttending);
  }, []);

  function toggle(c: Conference) {
    const next = toggleAttending(attending, c);
    setAttending(next);
    void saveAttending(next);
  }

  const feed = useConferenceFeed();
  const today = useMemo(() => todayISO(), []);
  const all = useMemo(() => upcomingConferences(feed.conferences, today), [feed, today]);
  // Congresses and workshops/courses (owner 2026-12-10: "add workshops for urology").
  // Saudi and Arab meetings get their own tab (owner 2026-12-12: "National
  // conferences and the Arabic one are also very important").
  const [show, setShow] = useState<'all' | 'regional' | 'congress' | 'workshop'>('all');
  const upcoming = useMemo(
    () =>
      all.filter((c) =>
        show === 'all' ? true : show === 'regional' ? Boolean(c.regional) : (show === 'workshop') === isWorkshop(c),
      ),
    [all, show],
  );
  const count = (k: 'congress' | 'workshop') => all.filter((c) => (k === 'workshop') === isWorkshop(c)).length;

  function addOne(c: Conference) {
    setExportError(false);
    if (!saveICS(c.id, [toEvent(c)])) setExportError(true);
  }

  function addAll() {
    setExportError(false);
    if (!saveICS('urology-conferences', upcoming.map(toEvent))) setExportError(true);
  }

  return (
    <>
      <PageHero
        eyebrow="Calendar"
        title="Conferences"
        lede="Upcoming urology congresses, workshops and courses: dates, venue and the official website. Add any one to your calendar, or add them all at once. Always confirm on the official site before booking; dates can change."
      >
        <HeroTabs
          className="mb-3"
          value={show}
          onChange={setShow}
          items={[
            { id: 'all', label: 'All', count: all.length },
            { id: 'regional', label: 'Regional', count: all.filter((c) => c.regional).length },
            { id: 'congress', label: 'Congresses', count: count('congress') },
            { id: 'workshop', label: 'Workshops', count: count('workshop') },
          ]}
        />
        <p className="text-[12px] text-white/70">
          List updated{' '}
          {new Date(feed.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
        </p>
      </PageHero>
      <PageBody narrow>

        {upcoming.length === 0 && (
          <p className="rounded-[16px] border border-line bg-navy-2 p-5 text-[13px] text-muted">
            {show === 'workshop'
              ? 'No upcoming workshops are listed yet.'
              : show === 'regional'
                ? 'No upcoming Saudi or Arab meetings are listed yet.'
                : 'No upcoming congresses are listed yet.'} New dates are added once the organiser confirms them.
          </p>
        )}

        {upcoming.length > 1 && (
          <button
            type="button"
            onClick={addAll}
            className="min-h-[44px] w-full rounded-[10px] bg-violet-deep py-3 text-[14px] font-medium text-white transition-opacity hover:opacity-90"
          >
            Add all {upcoming.length} to calendar
          </button>
        )}

        {exportError && (
          <p className="rounded-[10px] border border-crimson/50 bg-crimson/[0.10] px-4 py-3 text-[12px] text-muted">
            Could not create the calendar file in this browser. Open the official website and add
            the dates manually.
          </p>
        )}

        <div className="space-y-4">
          {upcoming.map((c) => {
            const days = daysUntil(c.startDate, today);
            return (
              <div key={c.id} className="rounded-[16px] border border-line bg-navy-2 p-5">
                <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[16px] font-medium">{c.name}</h3>
                      {isWorkshop(c) && (
                        <span className="rounded-full border border-line bg-steel px-2 py-0.5 text-[12px] font-medium text-muted">
                          Workshop
                        </span>
                      )}
                      {c.regional && (
                        <span className="rounded-full border border-teal/50 bg-teal/[0.12] px-2 py-0.5 text-[12px] font-medium text-teal">
                          Regional
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[13px] text-muted">{c.fullName}</p>
                  </div>
                  {days > 0 && (
                    <span className="whitespace-nowrap text-[12px] font-medium text-muted-2">
                      in {days} day{days === 1 ? '' : 's'}
                    </span>
                  )}
                </div>

                <dl className="mb-3 space-y-1 text-[13px]">
                  <div className="flex gap-2">
                    <dt className="w-16 flex-shrink-0 font-medium text-ink">Dates</dt>
                    <dd className="font-mono text-ink">{formatSpan(c.startDate, c.endDate)}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-16 flex-shrink-0 font-medium text-ink">Where</dt>
                    <dd className="text-muted">
                      {c.city}, {c.country}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-16 flex-shrink-0 font-medium text-ink">Host</dt>
                    <dd className="text-muted">{c.organisation}</dd>
                  </div>
                </dl>

                <p className="mb-4 text-[13px] leading-relaxed text-muted">{c.notes}</p>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center rounded-[8px] border border-line bg-navy px-3 py-1.5 text-[12px] font-medium text-violet-soft transition-colors hover:border-violet"
                  >
                    Official website ↗
                  </a>
                  <button
                    type="button"
                    onClick={() => addOne(c)}
                    className="inline-flex min-h-[44px] items-center rounded-[8px] border border-line bg-navy px-3 py-1.5 text-[12px] font-medium text-teal transition-colors hover:border-teal"
                  >
                    Add to calendar
                  </button>
                  {(() => {
                    const going = attending.some((a) => a.id === c.id);
                    return (
                      <button
                        type="button"
                        aria-pressed={going}
                        onClick={() => toggle(c)}
                        className={cn(
                          'inline-flex min-h-[44px] items-center rounded-[8px] border px-3 py-1.5 text-[12px] font-medium transition-colors',
                          going ? 'border-violet bg-violet/[0.16] text-violet-soft' : 'border-line bg-navy text-muted hover:border-violet',
                        )}
                      >
                        {going ? '✓ Attending' : "I'm attending"}
                      </button>
                    );
                  })()}
                </div>
                {attending.some((a) => a.id === c.id) && (
                  <p className="mt-2 text-[12px] text-muted-2">After it ends, the CME tracker will offer to log it.</p>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-[12px] text-muted-2">
          Dates and venues were verified against each organiser’s official page when this list was
          compiled. In the iPhone app they go straight into your calendar; on the web you get an .ics file.
        </p>
      </PageBody>
    </>
  );
}
