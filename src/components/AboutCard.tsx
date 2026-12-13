import { ChevronRightIcon } from '@/components/icons';

/** Opens the About screen; at the foot of Home (owner, 2026-12-13) and in More. */
export function AboutCard({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-[44px] w-full items-center gap-3 rounded-[16px] border border-line bg-navy-2 p-5 text-left transition-colors hover:border-violet"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium">About UroApp</span>
        <span className="block text-[13px] text-muted">Why it was built, and who built it</span>
      </span>
      <ChevronRightIcon className="shrink-0 text-[16px] text-muted-2" />
    </button>
  );
}
