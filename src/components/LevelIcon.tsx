import { FoodIcon } from '@/components/FoodIcon';
import { STAMP_SYMBOLS } from '@/components/stampArt';
import { LEVELS, type Level } from '@/utils/foodTheme';

/**
 * The icon of a level, wherever it appears (header, Profile, Strada dei livelli, friends, celebrations). The last
 * level is told apart without a new drawing: a golden glow and the passport's crown in the corner.
 */
export function LevelIcon({ level, size, className = '' }: { level: Level; size: number; className?: string }) {
  const top = level === LEVELS[LEVELS.length - 1];
  if (!top) return <FoodIcon name={level.icon} size={size} className={className} />;
  const crown = Math.max(12, Math.round(size * 0.5));
  return (
    <span className={`relative inline-flex ${className}`} style={{ width: size, height: size }}>
      <FoodIcon name={level.icon} size={size} className="drop-shadow-[0_0_4px_rgba(255,199,44,0.95)]" />
      <svg
        width={crown}
        height={crown}
        viewBox="0 0 48 48"
        aria-hidden="true"
        className="absolute"
        style={{ top: -crown * 0.45, right: -crown * 0.35, transform: 'rotate(14deg)' }}
        fill="#FFC72C"
        stroke="#3B2A22"
        strokeWidth="3.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        dangerouslySetInnerHTML={{ __html: STAMP_SYMBOLS.crown }}
      />
    </span>
  );
}
