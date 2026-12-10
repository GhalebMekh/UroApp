import type { ScreenLink } from '@/navigation';
import { hasAccess, useEntitlements, TIER_LABEL } from '@/lib/entitlements';
import { FEATURE_TIER, PAYWALL_ENABLED } from '@/lib/featureTiers';
import { cn } from '@/lib/cn';
import { tileById, type Tile } from './quickTiles';

/**
 * The user's pinned workspaces as large labelled tiles: the first thing on
 * Home (owner feedback 2026-12-09: "make the home screen easier and
 * friendlier"). Two per row on a phone, three on a wide phone or small
 * tablet, four on iPad. Each tile is its own card, so nothing is boxed twice.
 */
export function QuickAccess({
  ids,
  onOpenLink,
  className,
}: {
  ids: readonly string[];
  onOpenLink: (link: ScreenLink) => void;
  className?: string;
}) {
  const { tier } = useEntitlements();
  const tiles = ids.map(tileById).filter((t): t is Tile => !!t);

  if (tiles.length === 0) {
    return (
      <section className={cn('rounded-card border border-line bg-navy-2 p-5', className)}>
        <p className="text-[13px] text-muted">No shortcuts pinned. Tap Edit Home to add some.</p>
      </section>
    );
  }

  return (
    <nav aria-label="Shortcuts" className={cn('grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4', className)}>
      {tiles.map(({ id, label, note, Icon, link, feature }) => {
        const required = feature ? FEATURE_TIER[feature] : null;
        const locked = PAYWALL_ENABLED && required !== null && !hasAccess(tier, required);
        return (
          <button
            key={id}
            type="button"
            onClick={() => onOpenLink(link)}
            className="group relative flex min-h-[108px] flex-col items-start justify-between gap-3 rounded-card border border-line bg-navy-2 p-4 text-left transition-colors hover:bg-steel"
          >
            <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-steel text-[22px] text-violet transition-colors group-hover:bg-navy-2">
              <Icon />
            </span>
            <span className="block">
              <span className="block text-[16px] font-medium leading-tight text-ink">{label}</span>
              <span className="mt-1 block text-[12px] leading-tight text-muted-2">{note}</span>
            </span>
            {locked && required && (
              <span className="absolute right-3 top-3 text-[11px] text-muted-2">{TIER_LABEL[required]}</span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
