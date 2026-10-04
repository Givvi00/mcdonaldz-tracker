import { useId } from 'react';

/** design/reference/*.html "sigillo verificato": a six-point rosette seal, same path everywhere it appears
 * (Lista, Home, Dettaglio, Visita...), filled with a blue gradient and a soft blue glow. */
export const SEAL_PATH =
  'M12 1.8l2.5 1.8 3-.2 1.2 2.8 2.7 1.6-.8 3 1 2.8-2.1 2.2-.4 3-3 .5L12 21l-2.4-1.9-3-.5-.4-3-2.1-2.2 1-2.8-.8-3 2.7-1.6 1.2-2.8 3 .2z';

/**
 * A little "verified" seal for a visit confirmed by the phone's own GPS at the moment you marked it:
 * design/reference's rosette shape, gradient fill and glow, around a plain checkmark.
 */
export function VerifiedBadge({ size = 38 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      role="img"
      aria-label="Visita verificata"
      style={{ flex: 'none', filter: 'drop-shadow(0 0 5px rgba(91,155,255,.8))' }}
    >
      <defs>
        <linearGradient id={`verified-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A8CCFF" />
          <stop offset="1" stopColor="#2F6BE0" />
        </linearGradient>
      </defs>
      <path d={SEAL_PATH} fill={`url(#verified-grad-${uid})`} />
      <path d="M7 7.2a6.5 6.5 0 0 1 5-2.4" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" opacity=".6" />
      <path d="m8 12.2 3 3 5-5.6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
