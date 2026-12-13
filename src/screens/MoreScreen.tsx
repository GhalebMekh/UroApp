import { TIER_LABEL, type Tier, useEntitlements } from '@/lib/entitlements';
import { cn } from '@/lib/cn';
import { lockApp, passcodeEnabled } from '@/lib/passcode';
import { AppLockSettings } from '@/components/AppLockSettings';
import { AccountSettings } from '@/components/AccountSettings';
import { NotificationSettings } from '@/components/NotificationSettings';
import { AccentSettings } from '@/components/AccentSettings';
import { SubscriptionSettings } from '@/components/SubscriptionSettings';
import { previewMode } from '@/lib/preview';
import { PAYWALL_ENABLED } from '@/lib/featureTiers';
import { PageBody, PageHero } from '@/components/PageHero';
import { AboutCard } from '@/components/AboutCard';
import { WardMessageSettings } from '@/components/WardMessageSettings';
import { ChevronRightIcon } from '@/components/icons';
import { APP_STORE_REVIEW_URL, ratingSupported } from '@/lib/rating';
import { PRIVACY_URL, TERMS_URL } from '@/lib/legal';

/** e.g. "24 Oct 2026, 10:30" — readable without a timezone lookup. */
const builtAt = new Date(__BUILD_TIME__).toLocaleString('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const TIERS: Tier[] = ['resident', 'pro', 'elite'];

/** Settings / about — houses the medical disclaimer and Restore Purchases.
 *  (Workspaces now live under the Clinical and Academic hubs.) */
export function MoreScreen({ onOpenAbout }: { onOpenAbout: () => void }) {
  const { tier, setTier } = useEntitlements();

  return (
    <>
      <PageHero
        eyebrow="UroApp"
        title="More"
        lede="Your account and backup, appearance, app lock, purchases and the medical disclaimer."
      />
      <PageBody narrow>
        {/* First, so the profile button on Home lands on it. */}
        <AccountSettings />

        {/* Plan + Restore Purchases — Restore must be visible whenever something can
            be bought (CLAUDE.md, guideline 3.1.1). Shown with the paywall: without
            it there is nothing to buy or restore, and a dead button fails review (2.1). */}
        {PAYWALL_ENABLED && <SubscriptionSettings />}

        {/* Medical disclaimer — required visible (CLAUDE.md) */}
        <section className="rounded-[16px] border border-line bg-navy-2 p-5">
          <h3 className="mb-2 text-[15px] font-medium">Medical disclaimer</h3>
          <p className="text-[13px] text-muted">
            UroApp is an educational and decision-support tool for licensed
            healthcare professionals. It stores no patient-identifiable data;
            calculator inputs stay on your device. Every score and summary must
            be verified against primary sources and local protocols.
            Clinical responsibility remains with the treating physician.
          </p>
        </section>

        <AccentSettings />

        <AppLockSettings />

        <NotificationSettings />

        <WardMessageSettings />

        {ratingSupported() && (
          <a
            href={APP_STORE_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] items-center gap-3 rounded-[16px] border border-line bg-navy-2 p-5 transition-colors hover:border-violet"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium">Rate UroApp</span>
              <span className="block text-[13px] text-muted">Opens the App Store</span>
            </span>
            <ChevronRightIcon className="shrink-0 text-[16px] text-muted-2" />
          </a>
        )}

        <AboutCard onOpen={onOpenAbout} />

        {/* Always reachable in the app, not only at first launch (guideline 5.1.1(i)). */}
        <section aria-label="Legal" className="divide-y divide-line rounded-[16px] border border-line bg-navy-2 px-5">
          {[
            { label: 'Privacy Policy', url: PRIVACY_URL },
            { label: 'Terms of Use', url: TERMS_URL },
          ].map(({ label, url }) => (
            <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-[52px] items-center gap-3 text-[15px] font-medium">
              <span className="min-w-0 flex-1">{label}</span>
              <ChevronRightIcon className="shrink-0 text-[16px] text-muted-2" />
            </a>
          ))}
        </section>

        {/* Lets a shared or borrowed device be handed over locked. Hidden when
            no passcode is configured, where the button would do nothing. */}
        {passcodeEnabled && (
          <section className="rounded-[16px] border border-line bg-navy-2 p-5">
            <h3 className="text-[15px] font-medium">Access</h3>
            <p className="mb-3 text-[12px] text-muted-2">
              Locking clears this device’s unlock; the passcode is needed again.
            </p>
            <button
              type="button"
              onClick={() => void lockApp()}
              className="min-h-[44px] w-full rounded-[10px] border border-line bg-navy py-3 text-[14px] font-medium text-ink transition-colors hover:border-violet"
            >
              Lock this device
            </button>
          </section>
        )}

        {/* Development-only tier switcher, so gated screens can be previewed.
            Stripped from production builds: in the App Store build it would
            unlock paid tiers without in-app purchase (guideline 3.1.1).
            RevenueCat owns the real entitlement. */}
        {import.meta.env.DEV && (
        <section className="rounded-[16px] border border-line bg-navy-2 p-5">
          <h3 className="text-[15px] font-medium">Subscription tier</h3>
          <p className="mb-3 text-[12px] text-muted-2">
            Development only: overrides the RevenueCat entitlement on this device.
          </p>
          <div className="flex gap-2">
            {TIERS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTier(t)}
                className={cn(
                  'min-h-[44px] flex-1 rounded-[10px] border px-3 py-2.5 text-[13px] transition-colors',
                  t === tier
                    ? 'border-violet bg-violet/[0.18] font-medium text-violet-soft'
                    : 'border-line bg-navy text-muted hover:border-violet',
                )}
              >
                {TIER_LABEL[t]}
              </button>
            ))}
          </div>
        </section>
        )}

        {/* Which build this is. A deployed copy otherwise gives no way to tell
            whether the latest commit has gone live. */}
        <p className="text-center font-mono text-[12px] text-muted-2">
          {previewMode ? 'Web preview' : 'Build'} {__BUILD_COMMIT__} · {builtAt}
        </p>
      </PageBody>
    </>
  );
}
