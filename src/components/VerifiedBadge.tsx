import { useId } from 'react';

/** A ten-point rosette seal, evenly spaced (alternating 10/8 radius every 18°) so every point is the same size.
 * Same path everywhere it appears (Lista, Home, Dettaglio, Visita...), filled with a blue gradient and a soft,
 * breathing glow. */
export const SEAL_PATH =
  'M12 2L14.47 4.39 17.88 3.91 18.47 7.3 21.51 8.91 20 12 21.51 15.09 18.47 16.7 17.88 20.09 14.47 19.61 12 22 9.53 19.61 6.12 20.09 5.53 16.7 2.49 15.09 4 12 2.49 8.91 5.53 7.3 6.12 3.91 9.53 4.39Z';

/** A tiny four-point sparkle, centred on its own origin so it can be placed anywhere with a translate. */
const SPARKLE_PATH = 'M0 -2.4L0.65 -0.65 2.4 0 0.65 0.65 0 2.4 -0.65 0.65 -2.4 0 -0.65 -0.65Z';

/**
 * A little "verified" seal for a visit confirmed by the phone's own GPS at the moment you marked it:
 * design/reference's rosette shape, gradient fill and glow, around a plain checkmark — a bit of life (a breathing
 * glow, two twinkling sparkles) instead of sitting static, same as the verified pin on the map.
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
      <circle cx="12" cy="12" r="11" fill="#2F6BE0" opacity=".25" className="mz-verified-glow" />
      <path d={SEAL_PATH} fill={`url(#verified-grad-${uid})`} />
      <path d="M7 7.2a6.5 6.5 0 0 1 5-2.4" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" opacity=".6" />
      <path d="m8 12.2 3 3 5-5.6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(21.51 8.91)">
        <path d={SPARKLE_PATH} fill="#fff" className="mz-verified-sparkle" />
      </g>
      <g transform="translate(2.49 15.09)">
        <path d={SPARKLE_PATH} fill="#fff" className="mz-verified-sparkle" style={{ animationDelay: '0.9s' }} />
      </g>
    </svg>
  );
}
