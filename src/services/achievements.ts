import type { McDonald, Visit } from '@shared/types';
import { getAchievements, addAchievement } from './db';
import { countedMcdonalds, visitedIdSet } from '@/utils/catalog';
import { restaurantKind } from '@/utils/foodTheme';
import { visitCount } from '@/utils/checkins';
import { completedRegions } from './regions';

// The achievements are the stamps of the passport. Each one belongs to a family (colour and page in the passport)
// and has a shape and a symbol (see components/stampArt.ts). Secret ones show only "???" until you get them.

export type StampFamily = 'regioni' | 'geo' | 'tipi' | 'visite' | 'verificate' | 'ritorni' | 'ritmo' | 'rari' | 'segreti';
export type StampShape = 'circle' | 'rect' | 'shield' | 'hex';

export interface AchievementProgress {
  current: number;
  target: number;
  label?: string;
}

export interface AchievementDef {
  id: string;
  family: StampFamily;
  shape: StampShape;
  symbol: string;
  name: string;
  description: string;
  secret?: boolean;
}

export const FAMILIES: ReadonlyArray<{ id: StampFamily; title: string; blurb: string }> = [
  { id: 'regioni', title: 'Regioni', blurb: "Il tuo giro d'Italia. Solo visite verificate." },
  { id: 'geo', title: 'Geografia', blurb: 'Dove sei arrivato. Solo visite verificate.' },
  { id: 'tipi', title: 'Tipi di locale', blurb: 'Ogni locale ha il suo timbro. Solo visite verificate.' },
  { id: 'visite', title: 'Visite', blurb: "Quanti McDonald's diversi hai segnato, senza fretta." },
  { id: 'verificate', title: 'Verificate', blurb: 'Segnate mentre eri davvero lì: il sigillo blu.' },
  { id: 'ritorni', title: 'Ritorni', blurb: "Quando un McDonald's diventa il tuo posto: tornarci conta." },
  { id: 'ritmo', title: 'Ritmo', blurb: 'Non quante volte: quanto spesso. La costanza fa il ritmo.' },
  { id: 'rari', title: 'Rarità', blurb: 'Quelli che non capitano a tutti.' },
  { id: 'segreti', title: 'Pagina segreta', blurb: 'Alcuni timbri non dicono come si ottengono: li scopri per caso.' },
];

const def = (
  id: string,
  family: StampFamily,
  shape: StampShape,
  symbol: string,
  name: string,
  description: string,
  secret = false,
): AchievementDef => ({ id, family, shape, symbol, name, description, secret });

// The first three ids and REGIONAL_MASTER are older ids kept as they were, so what you already unlocked stays unlocked.
export const ACHIEVEMENT_LIST: readonly AchievementDef[] = [
  def('FIRST_STAMP', 'regioni', 'circle', 'pin', 'Primo timbro', "Segna il tuo primo McDonald's"),
  def('EXPLORER', 'regioni', 'circle', 'compass', 'Esploratore', "Visita McDonald's in 5 regioni (visite verificate)"),
  def('HALF_ITALY', 'regioni', 'circle', 'map', 'Mezza Italia', "Visita McDonald's in 10 regioni (visite verificate)"),
  def('NATION_CONQUEROR', 'regioni', 'circle', 'flag', "Giro d'Italia a morsi", "Visita almeno un McDonald's in ogni regione (visite verificate)"),
  def('LOCAL_HERO', 'regioni', 'circle', 'pincheck', 'Eroe del quartiere', "Visita 5 McDonald's nella stessa regione (visite verificate)"),
  def('REGIONAL_MASTER', 'regioni', 'circle', 'crown', 'Regione spolpata', "Completa tutti i McDonald's di una regione (visite verificate)"),
  def('HALF_ALBUM', 'regioni', 'circle', 'star', 'Album a metà', 'Completa 10 regioni (visite verificate)'),
  def('NORTH_SOUTH', 'geo', 'hex', 'ns', 'Da Nord a Sud', "Visita il McDonald's più a nord e quello più a sud (visite verificate)"),
  def('ISLANDER', 'geo', 'hex', 'island', 'Isolano', "Un McDonald's in Sicilia e uno in Sardegna (visite verificate)"),
  def('METROPOLITAN', 'geo', 'hex', 'skyline', 'Metropolitano', 'Roma, Milano, Napoli e Torino (visite verificate)'),
  def('PROVINCES_30', 'geo', 'hex', 'mapdots', 'Una per provincia', "Visita McDonald's in 30 province diverse (visite verificate)"),
  def('AIRPORT', 'tipi', 'rect', 'plane', 'Check-in gate', "Un McDonald's in aeroporto (visita verificata)"),
  def('STATION', 'tipi', 'rect', 'train', 'Sul binario 1', "Un McDonald's in stazione (visita verificata)"),
  def('DRIVE', 'tipi', 'rect', 'car', 'Dal finestrino', "Un McDonald's con il Drive (visita verificata)"),
  def('MALL', 'tipi', 'rect', 'bag', 'Shopping e panini', "Un McDonald's in un centro commerciale (visita verificata)"),
  def('HIGHWAY', 'tipi', 'rect', 'road', 'Pausa in autostrada', "Un McDonald's in area di servizio (visita verificata)"),
  def('ALL_KINDS', 'tipi', 'rect', 'star', 'Collezione completa', 'Un McDonald\'s per ogni tipo di locale (visite verificate)'),
  def('VISITS_10', 'visite', 'circle', 'pin', 'Menu per dieci', "Segna 10 McDonald's diversi"),
  def('VISITS_25', 'visite', 'circle', 'map', 'Venticinque e non sentirli', "Segna 25 McDonald's diversi"),
  def('VISITS_50', 'visite', 'circle', 'star', 'Mezzo centinaio', "Segna 50 McDonald's diversi"),
  def('VISITS_100', 'visite', 'circle', 'crown', 'Cento Mc', "Segna 100 McDonald's diversi"),
  def('VISITS_250', 'visite', 'circle', 'flag', 'Leggenda del banco', "Segna 250 McDonald's diversi"),
  def('VERIFIED_5', 'verificate', 'circle', 'pincheck', 'Primo sigillo', '5 visite verificate: segnate mentre eri davvero lì'),
  def('GPS_VERIFIED', 'verificate', 'circle', 'pincheck', 'Sul posto', '25 visite verificate: segnate mentre eri davvero lì'),
  def('VERIFIED_50', 'verificate', 'circle', 'pincheck', 'Sigillo di ferro', '50 visite verificate'),
  def('VERIFIED_100', 'verificate', 'circle', 'crown', 'Cento sigilli', '100 visite verificate'),
  def('RETURN_2', 'ritorni', 'circle', 'return', 'Habitué', "Torna 2 volte nello stesso McDonald's"),
  def('RETURN_5', 'ritorni', 'circle', 'home', 'Di casa', "Torna 5 volte nello stesso McDonald's"),
  def('RETURN_10', 'ritorni', 'circle', 'pins', 'Cliente affezionato', "Torna almeno 2 volte in 10 McDonald's diversi"),
  def('RETURN_PLACE_10', 'ritorni', 'circle', 'heart', 'Fedelissimo', "Torna 10 volte nello stesso McDonald's"),
  def('COMMUTER', 'ritorni', 'circle', 'route', 'Pendolare', "Torna in 3 McDonald's diversi della stessa provincia"),
  def('WEEKS_4', 'ritmo', 'circle', 'calendar', 'Settimana dopo settimana', 'Almeno una visita a settimana per 4 settimane di fila'),
  def('LUNCH_DINNER', 'ritmo', 'circle', 'cutlery', 'Pranzo e cena', "Pranzo e cena nello stesso McDonald's, lo stesso giorno"),
  def('BEFORE_CLOSING', 'rari', 'shield', 'hourglass', 'Ci sono stato prima che chiudesse', "Hai verificato la visita in un McDonald's che poi ha chiuso"),
  def('PIONEER', 'rari', 'shield', 'rocket', 'Pioniere', "Una visita verificata in un McDonald's appena aperto"),
  def('CRITIC', 'rari', 'shield', 'star', 'Critico gastronomico', "Vota almeno 25 McDonald's che hai visitato"),
  def('NIGHT_OWL', 'segreti', 'circle', 'moon', 'Nottambulo', 'Una visita verificata tra mezzanotte e le cinque', true),
  def('FERRAGOSTO', 'segreti', 'circle', 'sun', 'Ferragosto a tavola', "Una visita verificata il 15 agosto", true),
  def('DOUBLE', 'segreti', 'circle', 'two', 'Doppietta', "Due visite verificate nello stesso giorno", true),
  def('LUCKY_77', 'segreti', 'circle', 'seven', 'Fortunello', "Il tuo 77° McDonald's", true),
];

export const ACHIEVEMENTS: Record<string, AchievementDef> = Object.fromEntries(ACHIEVEMENT_LIST.map(a => [a.id, a]));

const ALL_KINDS = ['Aeroporto', 'Stazione', 'Area di servizio', 'Drive', 'Centro commerciale'];
const METROPOLIS = ['Roma', 'Milano', 'Napoli', 'Torino'];
const NEW_FOR_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

const yes = (done: boolean): AchievementProgress => ({ current: done ? 1 : 0, target: 1 });
const count = (current: number, target: number, label?: string): AchievementProgress => ({
  current: Math.min(current, target),
  target,
  label,
});

export function getAchievementProgress(mcdonalds: McDonald[], visits: Visit[]): Record<string, AchievementProgress> {
  const visitedIds = visitedIdSet(visits);
  const byId = new Map(mcdonalds.map(mc => [mc.id, mc]));

  // Regions, geography, the kinds of place and the closed restaurant only count visits the GPS confirmed; "Primo timbro" and the totals count every visit
  const verifiedVisits = visits.filter(v => v.verified);
  const verifiedIds = visitedIdSet(verifiedVisits);
  const verifiedMcs = [...verifiedIds].map(id => byId.get(id)).filter((mc): mc is McDonald => !!mc);
  const counted = countedMcdonalds(mcdonalds, verifiedVisits);

  // Per region: open restaurants plus closed ones you visited; a closure never undoes a regional completion
  const totalByRegion: Record<string, number> = {};
  const visitedByRegion: Record<string, number> = {};
  for (const mc of counted) {
    totalByRegion[mc.region] = (totalByRegion[mc.region] || 0) + 1;
    if (verifiedIds.has(mc.id)) visitedByRegion[mc.region] = (visitedByRegion[mc.region] || 0) + 1;
  }
  let topRegion = { region: '', count: 0 };
  let bestPartial = { region: '', current: 0, target: 1 };
  let anyRegionComplete = false;
  for (const [region, n] of Object.entries(visitedByRegion)) {
    const total = totalByRegion[region];
    if (n > topRegion.count) topRegion = { region, count: n };
    if (n === total) anyRegionComplete = true;
    if (n / total > bestPartial.current / bestPartial.target) bestPartial = { region, current: n, target: total };
  }
  const regionsVisited = Object.keys(visitedByRegion).length;
  const totalRegions = new Set(counted.map(m => m.region)).size;

  const provinces = new Set(verifiedMcs.map(mc => mc.city));
  const kinds = new Set(verifiedMcs.map(mc => restaurantKind(mc)?.label).filter((k): k is string => !!k));

  // Northernmost and southernmost restaurant of the whole list
  const located = mcdonalds;
  const north = located.reduce<McDonald | null>((best, mc) => (!best || mc.lat > best.lat ? mc : best), null);
  const south = located.reduce<McDonald | null>((best, mc) => (!best || mc.lat < best.lat ? mc : best), null);
  const northSouth = (north && verifiedIds.has(north.id) ? 1 : 0) + (south && verifiedIds.has(south.id) ? 1 : 0);

  const visitedRegions = new Set(verifiedMcs.map(mc => mc.region));
  const islands = (visitedRegions.has('Sicilia') ? 1 : 0) + (visitedRegions.has('Sardegna') ? 1 : 0);

  // Stamps that depend on exactly when you were there only count visits the GPS itself confirmed, not ones you just
  // said happened (whatever the time on them says, it could be edited or simply typed in later from the couch), and
  // they use the moment of that confirmation: an old visit verified today proves you were there today, not back then
  const live = visits.filter(v => v.verified).map(v => ({ mcdonaldId: v.mcdonaldId, at: v.verifiedAt ?? v.visitedAt }));
  const pioneer = live.some(v => {
    const mc = byId.get(v.mcdonaldId);
    const added = mc?.addedAt ? Date.parse(mc.addedAt) : NaN;
    return Number.isFinite(added) && v.at - added >= 0 && v.at - added < NEW_FOR_DAYS * DAY;
  });
  const beforeClosing = verifiedMcs.some(mc => !mc.opened);

  const nightOwl = live.some(v => new Date(v.at).getHours() < 5);
  const ferragosto = live.some(v => {
    const d = new Date(v.at);
    return d.getMonth() === 7 && d.getDate() === 15;
  });
  const perDay = new Map<string, number>();
  for (const v of live) {
    const key = new Date(v.at).toDateString();
    perDay.set(key, (perDay.get(key) || 0) + 1);
  }
  const doubleDay = [...perDay.values()].some(n => n >= 2);

  // Returns are counted by the GPS only (utils/checkins), so they cannot be typed in
  const bestReturns = Math.max(0, ...visits.map(v => visitCount(v) - 1));
  const loyalPlaces = visits.filter(v => visitCount(v) >= 3).length;

  // Back at the same restaurant at least once, grouped by province (the "city" of the list is the province)
  const backByProvince = new Map<string, number>();
  for (const v of visits) {
    const city = visitCount(v) >= 2 ? byId.get(v.mcdonaldId)?.city : undefined;
    if (city) backByProvince.set(city, (backByProvince.get(city) ?? 0) + 1);
  }
  const commuter = Math.max(0, ...backByProvince.values());

  // Lunch and dinner: two counted visits to the same restaurant on one calendar day (a return counts 4 hours apart at least)
  const lunchDinner = visits.some(v => {
    const days = new Map<string, number>();
    for (const at of [...(v.verified ? [v.verifiedAt ?? v.visitedAt] : []), ...(v.checkins ?? [])]) {
      const key = new Date(at).toDateString();
      days.set(key, (days.get(key) ?? 0) + 1);
    }
    return [...days.values()].some(n => n >= 2);
  });

  // Rhythm: weeks (Monday to Sunday) with at least one visit the GPS confirmed, returns included; the longest run in a row
  const weekOf = (at: number) => {
    const d = new Date(at);
    return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY + 3) / 7);
  };
  const weeks = [...new Set([...live.map(v => v.at), ...visits.flatMap(v => v.checkins ?? [])].map(weekOf))].sort((a, b) => a - b);
  let weekRun = 0;
  let bestWeekRun = 0;
  weeks.forEach((w, i) => {
    weekRun = i > 0 && w === weeks[i - 1] + 1 ? weekRun + 1 : 1;
    bestWeekRun = Math.max(bestWeekRun, weekRun);
  });

  const kind = (label: string) => yes(kinds.has(label));

  return {
    FIRST_STAMP: yes(visitedIds.size >= 1),
    EXPLORER: count(regionsVisited, 5),
    HALF_ITALY: count(regionsVisited, 10),
    NATION_CONQUEROR: { current: regionsVisited, target: totalRegions },
    LOCAL_HERO: { current: Math.min(topRegion.count, 5), target: 5, label: topRegion.region || undefined },
    REGIONAL_MASTER: anyRegionComplete
      ? { current: bestPartial.target, target: bestPartial.target, label: bestPartial.region }
      : { current: bestPartial.current, target: bestPartial.target, label: bestPartial.region || undefined },
    HALF_ALBUM: count(completedRegions(mcdonalds, verifiedVisits).length, 10),
    NORTH_SOUTH: count(northSouth, 2),
    ISLANDER: count(islands, 2),
    METROPOLITAN: count(METROPOLIS.filter(city => provinces.has(city)).length, METROPOLIS.length),
    PROVINCES_30: count(provinces.size, 30),
    AIRPORT: kind('Aeroporto'),
    STATION: kind('Stazione'),
    DRIVE: kind('Drive'),
    MALL: kind('Centro commerciale'),
    HIGHWAY: kind('Area di servizio'),
    ALL_KINDS: count(ALL_KINDS.filter(k => kinds.has(k)).length, ALL_KINDS.length),
    VISITS_10: count(visitedIds.size, 10),
    VISITS_25: count(visitedIds.size, 25),
    VISITS_50: count(visitedIds.size, 50),
    VISITS_100: count(visitedIds.size, 100),
    VISITS_250: count(visitedIds.size, 250),
    VERIFIED_5: count(verifiedVisits.length, 5),
    VERIFIED_50: count(verifiedVisits.length, 50),
    VERIFIED_100: count(verifiedVisits.length, 100),
    RETURN_2: count(bestReturns, 2),
    RETURN_5: count(bestReturns, 5),
    RETURN_10: count(loyalPlaces, 10),
    RETURN_PLACE_10: count(bestReturns, 10),
    COMMUTER: count(commuter, 3),
    WEEKS_4: count(bestWeekRun, 4),
    LUNCH_DINNER: yes(lunchDinner),
    BEFORE_CLOSING: yes(beforeClosing),
    PIONEER: yes(pioneer),
    CRITIC: count(visits.filter(v => v.rating).length, 25),
    GPS_VERIFIED: count(verifiedVisits.length, 25),
    NIGHT_OWL: yes(nightOwl),
    FERRAGOSTO: yes(ferragosto),
    DOUBLE: yes(doubleDay),
    LUCKY_77: count(visitedIds.size, 77),
  };
}

export async function checkAndUnlockAchievements(
  userId: string,
  mcdonalds: McDonald[],
  visits: Visit[],
): Promise<string[]> {
  const unlocked: string[] = [];
  const existing = await getAchievements(userId);
  const existingIds = new Set(existing.map(a => a.type));
  const progress = getAchievementProgress(mcdonalds, visits);

  for (const id of Object.keys(progress)) {
    if (existingIds.has(id)) continue;
    const { current, target } = progress[id];
    if (target > 0 && current >= target) {
      unlocked.push(id);
      await addAchievement({
        id: `ach_${Date.now()}_${id}`,
        userId,
        type: id,
        unlockedAt: Date.now(),
      });
    }
  }

  return unlocked;
}
