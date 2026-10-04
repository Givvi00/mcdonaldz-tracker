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

/**
 * DESIGN.md "Strada dei livelli": schermata a sé (prima era LevelRoadmap dentro il Profilo). Percorso verticale
 * sinuoso in SVG, un nodo per livello che alterna sinistra/destra; attuale grande con "Sei qui", tratto percorso
 * in giallo, prossimo con la barra, bloccati "???" con la sola soglia. Niente tema chiaro: come il passaporto,
 * resta sempre sui suoi colori (non c'è una PercorsoChiaro.html di riferimento).
 */
export function Percorso({ visited, onBack }: { visited: number; onBack: () => void }) {
  const { index: current, toNext } = levelInfo(visited);
  const next = LEVELS[current + 1];
  const prevMin = LEVELS[current].min;
  const pct = next ? Math.min(100, Math.round(((visited - prevMin) / (next.min - prevMin)) * 100)) : 100;

  const centers = LEVELS.map((_, i) => centerOf(i));
  const fullPath = centers.slice(1).map((c, i) => segment(centers[i], c)).join(' ');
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
    <div className="fixed inset-0 z-[1900] flex flex-col overflow-hidden bg-[#150F0F] text-[#FBF3EA]">
      <header className="flex flex-none items-center gap-1 px-3 pb-2" style={{ paddingTop: 'max(var(--safe-top), 16px)' }}>
        <button onClick={onBack} aria-label="Indietro" className="flex h-12 w-12 items-center justify-center rounded-full text-[#FBF3EA]">
          <Icon name="chevronLeft" size={26} />
        </button>
        <span className="font-display text-[21px] font-semibold">Il tuo percorso</span>
      </header>

      <main className="flex-1 overflow-y-auto px-5 pb-10">
        <div className="relative mx-auto" style={{ width: CANVAS_W * scale, height: svgH * scale }}>
        <div className="relative" style={{ width: CANVAS_W, height: svgH, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
          <svg width={350} height={svgH} viewBox={`0 0 350 ${svgH}`} aria-hidden="true" className="absolute left-0 top-0">
            <path d={fullPath} fill="none" stroke="#2D2220" strokeWidth={34} strokeLinecap="round" />
            <path d={fullPath} fill="none" stroke="#5A4742" strokeWidth={3} strokeLinecap="round" strokeDasharray="2 12" />
            {progressPath && (
              <path d={progressPath} fill="none" stroke="#FFC72C" strokeWidth={4} strokeLinecap="round" pathLength={100} strokeDasharray={`${pct} 100`} />
            )}
          </svg>

          {LEVELS.map((level, i) => {
            const { x, y } = centers[i];
            const state = i < current ? 'done' : i === current ? 'cur' : i === current + 1 ? 'next' : 'locked';
            const size = state === 'cur' ? BIG : SMALL;
            const onLeft = x === LEFT_X;
            const nodeStyle =
              state === 'cur'
                ? { background: '#4A1D18', border: '4px solid #FFC72C', boxShadow: '0 0 0 5px rgba(255,199,44,.18)' }
                : state === 'done'
                  ? { background: '#CC2318', border: '3px solid #FFB3A8' }
                  : state === 'next'
                    ? { background: '#2D2220', border: '3px dashed #FF8A7A' }
                    : { background: '#2D2220', border: '2px solid #4A3A36' };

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
                      style={{ right: -4, bottom: -4, width: size === BIG ? 23 : 19, height: size === BIG ? 23 : 19, background: '#150F0F', border: '2px solid #4A3A36', color: '#C4B0A7' }}
                    >
                      <Icon name="lock" size={size === BIG ? 13 : 11} stroke={2.4} />
                    </span>
                  )}
                </div>
                <div
                  className="absolute flex flex-col gap-0.5 rounded-2xl border border-[#3D2E2B] bg-[rgba(21,15,15,.92)] px-3 py-2.5"
                  style={{
                    top: y - size / 2 + (state === 'cur' ? 4 : 0),
                    width: 220,
                    textAlign: onLeft ? 'left' : 'right',
                    alignItems: onLeft ? 'flex-start' : 'flex-end',
                    ...(onLeft ? { left: x + size / 2 + 18 } : { left: x - size / 2 - 18 - 220 }),
                  }}
                >
                  <span className="text-xs font-bold tracking-[0.08em] text-[#C4B0A7]">
                    LIVELLO {i + 1}
                    {state === 'locked' && ` · ${level.min} RISTORANTI`}
                  </span>
                  <span className={`font-display text-lg font-semibold ${state === 'locked' || state === 'next' ? 'text-[#8A766E]' : 'text-[#FBF3EA]'}`}>
                    {state === 'locked' || state === 'next' ? '???' : level.name}
                  </span>
                  {state === 'cur' && (
                    <span className="self-start rounded-full bg-mz-yellow px-2.5 py-0.5 text-xs font-bold text-mz-on-yellow">Sei qui</span>
                  )}
                  {state === 'done' && <span className="text-[13px] text-[#C4B0A7]">Raggiunto a {level.min} ristoranti</span>}
                  {state === 'next' && (
                    <>
                      <div role="progressbar" aria-valuenow={visited - prevMin} aria-valuemin={0} aria-valuemax={next!.min - prevMin} className="h-2 w-full overflow-hidden rounded-full bg-[#3A2E2B]">
                        <div className="h-full bg-mz-red" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-[13px] text-[#C4B0A7]">
                        Mancano {toNext} {toNext === 1 ? 'visita' : 'visite'}
                      </span>
                    </>
                  )}
                  {state === 'locked' && <span className="text-[13px] text-[#C4B0A7]">{level.min} ristoranti</span>}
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
