import { useEffect, useState } from 'react';
import { FoodIcon } from '@/components/FoodIcon';
import { Icon } from '@/components/ui/Icon';
import { LEVELS, levelInfo } from '@/utils/foodTheme';

const PITCH = 150;
const TOP = 90;
const LEFT_X = 78;
const RIGHT_X = 272;
const BIG = 84;
const SMALL = 68;

const centerOf = (i: number) => ({ x: i % 2 === 0 ? LEFT_X : RIGHT_X, y: TOP + i * PITCH });
const segment = (a: { x: number; y: number }, b: { x: number; y: number }) => `M${a.x} ${a.y} C${a.x} ${a.y + PITCH / 2} ${b.x} ${a.y + PITCH / 2} ${b.x} ${b.y}`;

// DESIGN.md "Strada dei livelli" è l'unica schermata con due palette fisse invece dei token mz-*: deriva da
// design/reference/Percorso.html e PercorsoChiaro.html, non dal resto dell'app
const TONE = {
  dark: {
    bg: '#150F0F', text: '#FBF3EA', pathBg: '#2D2220', pathDash: '#5A4742',
    cur: { background: '#4A1D18', border: '4px solid #FFC72C', boxShadow: '0 0 0 5px rgba(255,199,44,.18)' },
    done: { background: '#CC2318', border: '3px solid #FFB3A8' },
    next: { background: '#2D2220', border: '3px dashed #FF8A7A' },
    locked: { background: '#2D2220', border: '2px solid #4A3A36' },
    lockBadgeBg: '#150F0F', lockBadgeBorder: '#4A3A36', lockBadgeColor: '#C4B0A7',
    cardBg: 'rgba(21,15,15,.92)', cardBorder: '#3D2E2B', label: '#C4B0A7', titleMuted: '#8A766E',
    progressBg: '#3A2E2B',
  },
  light: {
    bg: '#FFF8F0', text: '#2A1D1B', pathBg: '#F5EBE0', pathDash: '#CDBBAA',
    cur: { background: '#FBD9D2', border: '4px solid #FFC72C', boxShadow: '0 0 0 5px rgba(255,199,44,.18)' },
    done: { background: '#FBE1DC', border: '3px solid #CC2318' },
    next: { background: '#F5EBE0', border: '3px dashed #C0281B' },
    locked: { background: '#F5EBE0', border: '2px solid #D9C9BA' },
    lockBadgeBg: '#FFF8F0', lockBadgeBorder: '#D9C9BA', lockBadgeColor: '#6B574F',
    cardBg: 'rgba(255,248,240,.92)', cardBorder: '#E8DACB', label: '#6B574F', titleMuted: '#A8958B',
    progressBg: '#EADFD3',
  },
};

/**
 * DESIGN.md "Strada dei livelli": schermata a sé (prima era LevelRoadmap dentro il Profilo). Percorso verticale
 * sinuoso in SVG, un nodo per livello che alterna sinistra/destra; attuale grande con "Sei qui", tratto percorso
 * in giallo (tutto quello già fatto, non solo l'ultimo tratto), prossimo con la barra, bloccati "???" con la sola
 * soglia.
 */
export function Percorso({ visited, onBack }: { visited: number; onBack: () => void }) {
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    const observer = new MutationObserver(() => setIsDark(document.documentElement.classList.contains('dark')));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  const tone = isDark ? TONE.dark : TONE.light;

  const { index: current, toNext } = levelInfo(visited);
  const next = LEVELS[current + 1];
  const prevMin = LEVELS[current].min;
  const pct = next ? Math.min(100, Math.round(((visited - prevMin) / (next.min - prevMin)) * 100)) : 100;

  const centers = LEVELS.map((_, i) => centerOf(i));
  const fullPath = centers.slice(1).map((c, i) => segment(centers[i], c)).join(' ');
  // In giallo pieno tutti i tratti già percorsi (livello 0 fino all'attuale), poi il tratto verso il prossimo a metà
  const donePath = current > 0 ? centers.slice(1, current + 1).map((c, i) => segment(centers[i], c)).join(' ') : '';
  const progressPath = current + 1 < LEVELS.length ? segment(centers[current], centers[current + 1]) : '';
  const svgH = TOP + (LEVELS.length - 1) * PITCH + BIG;
  const CANVAS_W = 350;

  // Il canvas è largo 350px a misura fissa (come nel riferimento, pensato per 390px): sotto quella larghezza lo si
  // scala per intero, altrimenti a 360px il bordo destro delle schede di sinistra viene tagliato
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const compute = () => setScale(Math.min(1, (window.innerWidth - 40) / CANVAS_W));
    compute();
    window.addEventListener('resize', compute);
    return () => window.removeEventListener('resize', compute);
  }, []);

  return (
    <div className="fixed inset-0 z-[1900] flex flex-col overflow-hidden" style={{ background: tone.bg, color: tone.text }}>
      <header className="flex flex-none items-center gap-1 px-3 pb-2" style={{ paddingTop: 'max(var(--safe-top), 16px)' }}>
        <button onClick={onBack} aria-label="Indietro" className="flex h-12 w-12 items-center justify-center rounded-full" style={{ color: tone.text }}>
          <Icon name="chevronLeft" size={26} />
        </button>
        <span className="font-display text-[21px] font-semibold">Il tuo percorso</span>
      </header>

      <main className="flex-1 overflow-y-auto px-5 pb-10">
        <div className="relative mx-auto" style={{ width: CANVAS_W * scale, height: svgH * scale }}>
        <div className="relative" style={{ width: CANVAS_W, height: svgH, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
          <svg width={350} height={svgH} viewBox={`0 0 350 ${svgH}`} aria-hidden="true" className="absolute left-0 top-0">
            <path d={fullPath} fill="none" stroke={tone.pathBg} strokeWidth={34} strokeLinecap="round" />
            <path d={fullPath} fill="none" stroke={tone.pathDash} strokeWidth={3} strokeLinecap="round" strokeDasharray="2 12" />
            {donePath && <path d={donePath} fill="none" stroke="#FFC72C" strokeWidth={4} strokeLinecap="round" />}
            {progressPath && (
              <path d={progressPath} fill="none" stroke="#FFC72C" strokeWidth={4} strokeLinecap="round" pathLength={100} strokeDasharray={`${pct} 100`} />
            )}
          </svg>

          {LEVELS.map((level, i) => {
            const { x, y } = centers[i];
            const state = i < current ? 'done' : i === current ? 'cur' : i === current + 1 ? 'next' : 'locked';
            const size = state === 'cur' ? BIG : SMALL;
            const onLeft = x === LEFT_X;
            const nodeStyle = tone[state];
            const missing = level.min - visited;

            return (
              <div key={i}>
                <div
                  className="absolute flex items-center justify-center rounded-full"
                  style={{ left: x - size / 2, top: y - size / 2, width: size, height: size, boxSizing: 'border-box', ...nodeStyle }}
                >
                  {/* FoodIcon è un disegno a colori propri, non ricolorabile: gli stati bloccato/prossimo si distinguono
                      con l'opacità invece che con lo stroke (come nel riferimento, che usa icone a linea) */}
                  <FoodIcon name={level.icon} size={Math.round(size * 0.5)} className={state === 'locked' ? 'opacity-35' : state === 'next' ? 'opacity-60' : ''} />
                  {(state === 'next' || state === 'locked') && (
                    <span
                      className="absolute flex items-center justify-center rounded-full"
                      style={{ right: -4, bottom: -4, width: size === BIG ? 23 : 19, height: size === BIG ? 23 : 19, background: tone.lockBadgeBg, border: `2px solid ${tone.lockBadgeBorder}`, color: tone.lockBadgeColor }}
                    >
                      <Icon name="lock" size={size === BIG ? 13 : 11} stroke={2.4} />
                    </span>
                  )}
                </div>
                <div
                  className="absolute flex flex-col gap-0.5 rounded-2xl px-3 py-2.5"
                  style={{
                    top: y - size / 2 + (state === 'cur' ? 4 : 0),
                    width: 220,
                    textAlign: onLeft ? 'left' : 'right',
                    alignItems: onLeft ? 'flex-start' : 'flex-end',
                    background: tone.cardBg,
                    border: `1px solid ${tone.cardBorder}`,
                    ...(onLeft ? { left: x + size / 2 + 18 } : { left: x - size / 2 - 18 - 220 }),
                  }}
                >
                  <span className="text-xs font-bold tracking-[0.08em]" style={{ color: tone.label }}>
                    LIVELLO {i + 1}
                    {state === 'next' && ` · ${level.min} RISTORANTI`}
                  </span>
                  <span className="font-display text-lg font-semibold" style={{ color: state === 'locked' || state === 'next' ? tone.titleMuted : tone.text }}>
                    {state === 'locked' || state === 'next' ? '???' : level.name}
                  </span>
                  {state === 'cur' && (
                    <span className="self-start rounded-full bg-mz-yellow px-2.5 py-0.5 text-xs font-bold text-mz-on-yellow">Sei qui</span>
                  )}
                  {state === 'done' && <span className="text-[13px]" style={{ color: tone.label }}>Raggiunto a {level.min} ristoranti</span>}
                  {state === 'next' && (
                    <>
                      <div role="progressbar" aria-valuenow={visited - prevMin} aria-valuemin={0} aria-valuemax={next!.min - prevMin} className="h-2 w-full overflow-hidden rounded-full" style={{ background: tone.progressBg }}>
                        <div className="h-full bg-mz-red" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-[13px]" style={{ color: tone.label }}>
                        Mancano {toNext} {toNext === 1 ? 'visita' : 'visite'}
                      </span>
                    </>
                  )}
                  {state === 'locked' && (
                    <span className="text-[13px]" style={{ color: tone.label }}>
                      Mancano {missing} {missing === 1 ? 'ristorante' : 'ristoranti'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        </div>
      </main>
    </div>
  );
}
