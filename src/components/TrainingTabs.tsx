import { HeroTabs } from '@/components/PageHero';

export type TrainingScreen = 'rehearsal' | 'scenarios';

/**
 * OR training is one section with two tabs (owner feedback 2026-12-09:
 * "operative rehearsal and scenarios should be in one category").
 */
export function TrainingTabs({ value, onSwitch }: { value: TrainingScreen; onSwitch?: (s: TrainingScreen) => void }) {
  if (!onSwitch) return null;
  return (
    <HeroTabs
      className="max-w-md"
      value={value}
      onChange={onSwitch}
      items={[
        { id: 'rehearsal', label: 'Step rehearsal' },
        { id: 'scenarios', label: 'Decision scenarios' },
      ]}
    />
  );
}
