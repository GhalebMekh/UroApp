import { useId } from 'react';
import { cn } from '@/lib/cn';

/**
 * The app icon in miniature: the same violet-to-blue tile, two soft bubbles
 * and the rounded white U as the App Store icon
 * (ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png). Drawn as
 * a vector so it stays sharp at any size. The owner asked for it to match the
 * store icon (2026-12-12), replacing the flat accent tile from the unslop
 * pass; it keeps the icon's own colours whatever accent is chosen.
 */
export function BrandMark({ className }: { className?: string }) {
  const id = useId();
  const fill = `${id}-bg`;
  const clip = `${id}-clip`;
  return (
    <svg viewBox="0 0 1024 1024" aria-hidden="true" className={cn('shrink-0', className)}>
      <defs>
        <linearGradient id={fill} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8D7FF7" />
          <stop offset="0.55" stopColor="#6A5ADF" />
          <stop offset="1" stopColor="#4150D7" />
        </linearGradient>
        <clipPath id={clip}>
          <rect width="1024" height="1024" rx="230" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="1024" height="1024" fill={`url(#${fill})`} />
        <circle cx="880" cy="140" r="340" fill="#fff" fillOpacity="0.09" />
        <circle cx="400" cy="1030" r="222" fill="#fff" fillOpacity="0.07" />
        <path
          d="M332 262 V550 A180 180 0 0 0 692 550 V262"
          fill="none"
          stroke="#fff"
          strokeWidth="132"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
