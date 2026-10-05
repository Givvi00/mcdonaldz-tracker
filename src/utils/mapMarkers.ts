/** DESIGN.md "Pin mappa": goccia con bordo bianco; rosso (da visitare), verde con spunta (visitato), grigio (chiuso) */
export function pinColor(opened: boolean, visited: boolean): string {
  if (!opened) return '#8A7A72';
  return visited ? '#1FA463' : '#CC2318';
}

/** The teardrop shape (design/reference/Mappa.html), shared by every pin colour and the verified pin below. */
const TEARDROP_PATH = 'M0 0 C-10 -12 -15 -19 -15 -26 A15 15 0 1 1 15 -26 C15 -19 10 -12 0 0Z';

/**
 * The teardrop pin (design/reference/Mappa.html): a balloon shape pointing down, drawn once at a fixed size and
 * scaled with CSS so the "selected" state (bigger, with a yellow ring) reuses the same markup.
 */
export function pinMarkup(color: string, visited: boolean, selected: boolean): string {
  const ring = selected ? '<circle cx="0" cy="-26" r="24" fill="none" stroke="#FFC72C" stroke-width="3" />' : '';
  const glyph = visited
    ? '<path d="m-6 -26 4 4 8 -9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />'
    : '<circle cx="0" cy="-26" r="5" fill="#fff" />';
  return `
    <svg viewBox="-30 -56 60 60" width="${selected ? 44 : 32}" height="${selected ? 44 : 32}" style="overflow:visible;display:block;filter:drop-shadow(0 2px 4px rgba(0,0,0,.4));">
      <ellipse cx="0" cy="2" rx="9" ry="3" fill="#000" opacity=".3" />
      ${ring}
      <path d="${TEARDROP_PATH}" fill="${color}" stroke="#fff" stroke-width="2.5" />
      ${glyph}
    </svg>
  `;
}

/**
 * The verified pin (design/reference/Mappa.html and MappaChiaro.html): the same teardrop, but a glossy blue
 * gradient with a soft glow and a sparkle, instead of a colour fill. The halo behind it follows the theme
 * (`--mz-blue`: darker on the cream background, lighter on dark — same values the two references use). The glow
 * breathes and the sparkles twinkle (`mz-verified-glow`/`mz-verified-sparkle`, App.css — the same two classes the
 * rosette seal uses everywhere else) so "verificato" reads as lucente, not a flat static icon.
 */
export function verifiedPinMarkup(id: string, selected: boolean): string {
  const gid = `vpin-${id}`;
  const ring = selected ? '<circle cx="0" cy="-26" r="24" fill="none" stroke="#FFC72C" stroke-width="3" />' : '';
  return `
    <svg viewBox="-30 -56 60 60" width="${selected ? 44 : 32}" height="${selected ? 44 : 32}" style="overflow:visible;display:block;">
      <defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#A8CCFF" />
          <stop offset="1" stop-color="#2F6BE0" />
        </linearGradient>
      </defs>
      <ellipse cx="0" cy="2" rx="9" ry="3" fill="#000" opacity=".3" />
      ${ring}
      <g style="filter:drop-shadow(0 0 7px rgba(91,155,255,.95))">
        <circle cx="0" cy="-26" r="22" fill="rgb(var(--mz-blue))" opacity=".22" class="mz-verified-glow" />
        <path d="${TEARDROP_PATH}" fill="url(#${gid})" stroke="#fff" stroke-width="2.5" />
        <path d="M-9 -33a10 10 0 0 1 8 -6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75" />
        <path d="m-6 -26 4 4 8 -9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
      </g>
      <path d="M19 -44l1.8 4.6 4.6 1.8-4.6 1.8-1.8 4.6-1.8-4.6-4.6-1.8 4.6-1.8z" fill="#fff" class="mz-verified-sparkle" />
      <path d="M-20 -16l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="#fff" opacity=".85" class="mz-verified-sparkle" style="animation-delay:1s" />
    </svg>
  `;
}
