// Checks the passport (achievements as stamps), the regions album and the levels roadmap rules.
// Run with: npm run test:data
import assert from 'node:assert/strict';
import type { McDonald, Visit } from '../shared/types';
import { ACHIEVEMENT_LIST, getAchievementProgress } from '../src/services/achievements';
import { regionSummaries, regionTier } from '../src/services/regions';
import { STAMP_INK, STAMP_SHAPES, STAMP_SYMBOLS } from '../src/components/stampArt';
import { FOOD_ICONS, LEVELS } from '../src/utils/foodTheme';
import { pathPoints, pointInPolygon, pointsInside, splitName } from '../src/utils/regionSticker';
import { COLS, MIN_SAME_DISTANCE, patternSlots, wrappedDistance } from '../src/utils/patternLayout';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  ok  ${name}`);
}

let n = 0;
const mc = (over: Partial<McDonald> = {}): McDonald => ({
  id: `mc${String(++n).padStart(4, '0')}`,
  name: "McDonald's Test",
  lat: 43,
  lon: 12,
  region: 'Lazio',
  city: 'Roma',
  address: 'Via Roma 1',
  opened: true,
  ...over,
});
const visit = (m: McDonald, when = new Date(2026, 5, 10, 13, 0).getTime()): Visit => ({
  id: `v${++n}`,
  mcdonaldId: m.id,
  visitedAt: when,
});
/** A visit the GPS itself confirmed: the only kind that counts for the stamps that depend on exactly when it happened */
const verified = (m: McDonald, when?: number): Visit => ({ ...visit(m, when), verified: true });
const done = (list: McDonald[], visits: Visit[], id: string) => {
  const p = getAchievementProgress(list, visits)[id];
  return p.target > 0 && p.current >= p.target;
};

console.log('Passaporto, album e livelli');

test('ogni timbro ha forma, simbolo e colore disegnati, e un progresso calcolato', () => {
  const ids = new Set<string>();
  const progress = getAchievementProgress([mc()], []);
  for (const a of ACHIEVEMENT_LIST) {
    assert.ok(!ids.has(a.id), `id doppio ${a.id}`);
    ids.add(a.id);
    assert.ok(STAMP_SHAPES[a.shape], `forma mancante ${a.id}`);
    assert.ok(STAMP_SYMBOLS[a.symbol], `simbolo mancante ${a.id}`);
    assert.ok(STAMP_INK[a.family], `colore mancante ${a.id}`);
    assert.ok(progress[a.id], `progresso mancante ${a.id}`);
  }
});

test('gli id dei vecchi achievement sono rimasti, quelli delle serie di giorni no', () => {
  const ids = ACHIEVEMENT_LIST.map(a => a.id);
  for (const old of ['LOCAL_HERO', 'REGIONAL_MASTER', 'NATION_CONQUEROR']) assert.ok(ids.includes(old));
  assert.ok(!ids.some(id => id.startsWith('STREAK')));
});

test('senza visite non si sblocca niente', () => {
  const list = [mc(), mc({ region: 'Abruzzo', city: 'Chieti' })];
  for (const a of ACHIEVEMENT_LIST) assert.ok(!done(list, [], a.id), a.id);
});

test('primo timbro, esploratore e mezza Italia contano le regioni visitate', () => {
  const regions = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const list = regions.map(r => mc({ region: r, city: r }));
  assert.ok(done(list, [visit(list[0])], 'FIRST_STAMP'));
  assert.ok(!done(list, list.slice(0, 4).map(m => visit(m)), 'EXPLORER'));
  assert.ok(done(list, list.slice(0, 5).map(m => verified(m)), 'EXPLORER'));
  assert.ok(!done(list, list.slice(0, 9).map(m => verified(m)), 'HALF_ITALY'));
  assert.ok(done(list, list.map(m => verified(m)), 'HALF_ITALY'));
});

test('eroe del quartiere: 5 nella stessa regione', () => {
  const list = Array.from({ length: 6 }, () => mc());
  assert.ok(!done(list, list.slice(0, 4).map(m => visit(m)), 'LOCAL_HERO'));
  assert.ok(done(list, list.slice(0, 5).map(m => verified(m)), 'LOCAL_HERO'));
});

test('tipi di locale: aeroporto, stazione, drive, centro commerciale, area di servizio, e tutti insieme', () => {
  const airport = mc({ name: "McDonald's Ciampino Aeroporto" });
  const station = mc({ name: "McDonald's Roma Termini" });
  const drive = mc({ name: "McDonald's Crotone Drive" });
  const mall = mc({ name: "McDonald's Maximall" });
  const road = mc({ name: "McDonald's Area di servizio Nord" });
  const plain = mc();
  const list = [airport, station, drive, mall, road, plain];
  assert.ok(!done(list, [visit(airport)], 'AIRPORT'));
  assert.ok(done(list, [verified(airport)], 'AIRPORT') && !done(list, [verified(airport)], 'STATION'));
  assert.ok(done(list, [verified(station)], 'STATION'));
  assert.ok(done(list, [verified(drive)], 'DRIVE'));
  assert.ok(done(list, [verified(mall)], 'MALL'));
  assert.ok(done(list, [verified(road)], 'HIGHWAY'));
  assert.ok(!done(list, [verified(plain)], 'AIRPORT'));
  assert.ok(!done(list, [airport, station, drive, mall].map(m => verified(m)), 'ALL_KINDS'));
  assert.ok(done(list, [airport, station, drive, mall, road].map(m => verified(m)), 'ALL_KINDS'));
});

test('geografia: nord e sud, isole, metropoli, 30 province', () => {
  const north = mc({ lat: 46.7, region: 'Trentino-Alto Adige', city: 'Bolzano' });
  const south = mc({ lat: 36.7, region: 'Sicilia', city: 'Ragusa' });
  const sardinia = mc({ lat: 40, region: 'Sardegna', city: 'Cagliari' });
  const middle = mc({ lat: 42 });
  const list = [north, south, sardinia, middle];
  assert.ok(!done(list, [verified(north)], 'NORTH_SOUTH'));
  assert.ok(done(list, [verified(north), verified(south)], 'NORTH_SOUTH'));
  assert.ok(!done(list, [verified(south)], 'ISLANDER'));
  assert.ok(done(list, [verified(south), verified(sardinia)], 'ISLANDER'));

  const cities = ['Roma', 'Milano', 'Napoli', 'Torino'].map(city => mc({ city }));
  assert.ok(!done(cities, cities.slice(0, 3).map(m => verified(m)), 'METROPOLITAN'));
  assert.ok(done(cities, cities.map(m => verified(m)), 'METROPOLITAN'));

  const provinces = Array.from({ length: 30 }, (_, i) => mc({ city: `P${i}` }));
  assert.ok(!done(provinces, provinces.slice(0, 29).map(m => verified(m)), 'PROVINCES_30'));
  assert.ok(done(provinces, provinces.map(m => verified(m)), 'PROVINCES_30'));
});

test('rarità: un chiuso visitato conta, uno mai visitato no; pioniere solo entro 30 giorni dall apertura', () => {
  const closed = mc({ opened: false, closedAt: '2026-08-01' });
  const open = mc();
  assert.ok(done([closed, open], [verified(closed)], 'BEFORE_CLOSING'));
  assert.ok(!done([closed, open], [visit(closed)], 'BEFORE_CLOSING'));
  assert.ok(!done([closed, open], [verified(open)], 'BEFORE_CLOSING'));

  const fresh = mc({ addedAt: '2026-06-01' });
  assert.ok(done([fresh], [verified(fresh, new Date(2026, 5, 10, 12).getTime())], 'PIONEER'));
  assert.ok(!done([fresh], [verified(fresh, new Date(2026, 8, 10, 12).getTime())], 'PIONEER'));
  assert.ok(!done([open], [verified(open)], 'PIONEER'));
});

test('segreti: notte, Ferragosto, due nello stesso giorno, il 77°', () => {
  const list = Array.from({ length: 80 }, () => mc({ city: 'Roma' }));
  assert.ok(done(list, [verified(list[0], new Date(2026, 5, 10, 3, 0).getTime())], 'NIGHT_OWL'));
  assert.ok(!done(list, [verified(list[0], new Date(2026, 5, 10, 5, 0).getTime())], 'NIGHT_OWL'));
  assert.ok(done(list, [verified(list[0], new Date(2026, 7, 15, 13, 0).getTime())], 'FERRAGOSTO'));
  assert.ok(!done(list, [verified(list[0], new Date(2026, 7, 16, 13, 0).getTime())], 'FERRAGOSTO'));
  assert.ok(
    done(list, [verified(list[0], new Date(2026, 5, 10, 9).getTime()), verified(list[1], new Date(2026, 5, 10, 20).getTime())], 'DOUBLE'),
  );
  assert.ok(
    !done(list, [verified(list[0], new Date(2026, 5, 10, 9).getTime()), verified(list[1], new Date(2026, 5, 11, 9).getTime())], 'DOUBLE'),
  );
  // the 77th restaurant is just a count: it does not need to be verified
  assert.ok(!done(list, list.slice(0, 76).map(m => visit(m)), 'LUCKY_77'));
  assert.ok(done(list, list.slice(0, 77).map(m => visit(m)), 'LUCKY_77'));
});

test('solo le visite verificate col GPS valgono per i timbri a orario', () => {
  const list = Array.from({ length: 3 }, () => mc({ addedAt: '2026-06-01' }));
  const edited = (m: McDonald, when: number): Visit => ({ ...verified(m, when), verified: false, dateEdited: true });
  // a plain visit, marked without the GPS confirming you were there, at the right moment for each stamp
  assert.ok(!done(list, [visit(list[0], new Date(2026, 5, 10, 3, 0).getTime())], 'NIGHT_OWL'));
  assert.ok(!done(list, [visit(list[0], new Date(2026, 7, 15, 13, 0).getTime())], 'FERRAGOSTO'));
  assert.ok(!done(list, [visit(list[0], new Date(2026, 5, 10, 9).getTime()), visit(list[1], new Date(2026, 5, 10, 20).getTime())], 'DOUBLE'));
  assert.ok(!done(list, [visit(list[0], new Date(2026, 5, 10, 12).getTime())], 'PIONEER'));
  // a date changed by hand is never verified either, same result
  assert.ok(!done(list, [edited(list[0], new Date(2026, 5, 10, 3, 0).getTime())], 'NIGHT_OWL'));
  // the stamps that do not depend on the date still count either of these
  assert.ok(done(list, [visit(list[0], new Date(2026, 5, 10, 12).getTime())], 'FIRST_STAMP'));
});

test('critico gastronomico: conta i ristoranti votati, non i timbri già ottenuti', () => {
  const list = Array.from({ length: 27 }, () => mc());
  const visits = list.map(m => visit(m));
  const rated = (v: Visit): Visit => ({ ...v, rating: { cleanliness: 5, staff: 4, outdoorSpace: 3, speed: 5 } });
  assert.ok(!done(list, visits.map((v, i) => (i < 24 ? rated(v) : v)), 'CRITIC'));
  assert.ok(done(list, visits.map((v, i) => (i < 25 ? rated(v) : v)), 'CRITIC'));
});

test('sul posto: conta le visite verificate col GPS, non tocca livelli né regioni', () => {
  const list = Array.from({ length: 26 }, () => mc());
  const visits = list.map(m => visit(m));
  const gps = (v: Visit): Visit => ({ ...v, verified: true });
  assert.ok(!done(list, visits.map((v, i) => (i < 24 ? gps(v) : v)), 'GPS_VERIFIED'));
  assert.ok(done(list, visits.map((v, i) => (i < 25 ? gps(v) : v)), 'GPS_VERIFIED'));
  // le visite non verificate contano comunque per il resto (nessun cambio di livello/regione)
  assert.equal(getAchievementProgress(list, visits.map(v => ({ ...v, verified: false }))).FIRST_STAMP.current, 1);
});

test('regioni: completa quando ogni ristorante che conta è visitato; il chiuso mai visitato non blocca', () => {
  const a = mc({ region: 'Molise' });
  const b = mc({ region: 'Molise' });
  const closedNever = mc({ region: 'Molise', opened: false });
  const list = [a, b, closedNever];
  let s = regionSummaries(list, [visit(a)]).find(r => r.region === 'Molise')!;
  assert.deepEqual([s.total, s.visited, s.complete], [2, 1, false]);
  s = regionSummaries(list, [visit(a), visit(b)]).find(r => r.region === 'Molise')!;
  assert.ok(s.complete);
  assert.ok(!done(list, [visit(a), visit(b)], 'REGIONAL_MASTER'));
  assert.ok(done(list, [verified(a), verified(b)], 'REGIONAL_MASTER'));
});

test('regioni, geografia e tipi di locale contano solo le visite verificate; il primo timbro tutte', () => {
  const regions = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const list = regions.map(r => mc({ region: r, city: r }));
  const plain = list.map(m => visit(m));
  for (const id of ['EXPLORER', 'HALF_ITALY', 'PROVINCES_30', 'NORTH_SOUTH', 'ISLANDER', 'METROPOLITAN']) assert.ok(!done(list, plain, id), id);
  assert.ok(done(list, plain, 'FIRST_STAMP'));
  const airport = mc({ name: "McDonald's Ciampino Aeroporto" });
  assert.ok(!done([airport], [visit(airport)], 'AIRPORT'));
  // metà e metà: 4 verificate + 6 solo segnate non bastano per 5 regioni
  assert.ok(!done(list, [...list.slice(0, 4).map(m => verified(m)), ...list.slice(4).map(m => visit(m))], 'EXPLORER'));
});

test('timbri sulle visite: McDonald diversi segnati, ritorni esclusi', () => {
  const list = Array.from({ length: 250 }, (_, i) => mc({ city: `P${i}` }));
  const upTo = (k: number) => list.slice(0, k).map(m => visit(m));
  const steps: Array<[string, number]> = [['VISITS_10', 10], ['VISITS_25', 25], ['VISITS_50', 50], ['VISITS_100', 100], ['VISITS_250', 250]];
  for (const [id, k] of steps) {
    assert.ok(!done(list, upTo(k - 1), id), id);
    assert.ok(done(list, upTo(k), id), id);
  }
  // due visite allo stesso Mc sono un Mc solo
  assert.ok(!done(list, [...upTo(9), visit(list[0])], 'VISITS_10'));
});

test('timbri sulle verificate: 5, 25 (Sul posto), 50, 100 visite verificate; le solo segnate non contano', () => {
  const list = Array.from({ length: 100 }, () => mc());
  const ver = (k: number) => list.slice(0, k).map(m => verified(m));
  const steps: Array<[string, number]> = [['VERIFIED_5', 5], ['GPS_VERIFIED', 25], ['VERIFIED_50', 50], ['VERIFIED_100', 100]];
  for (const [id, k] of steps) {
    assert.ok(!done(list, ver(k - 1), id), id);
    assert.ok(done(list, ver(k), id), id);
    assert.ok(!done(list, list.slice(0, k).map(m => visit(m)), id), id);
  }
});

test('regioni: un ristorante nuovo la fa passare da oro ad argento, una chiusura non toglie nulla', () => {
  const a = mc({ region: 'Molise' });
  const visits = [visit(a)];
  const complete = regionSummaries([a], visits)[0];
  assert.equal(regionTier(complete, true), 'gold');
  const withNew = regionSummaries([a, mc({ region: 'Molise', addedAt: '2026-09-01' })], visits)[0];
  assert.equal(regionTier(withNew, true), 'silver');
  assert.equal(regionTier(withNew, false), 'progress');
  assert.equal(regionTier({ region: 'X', total: 3, visited: 0, complete: false }, false), 'empty');
  const closedVisited = { ...a, opened: false };
  assert.ok(regionSummaries([closedVisited], visits)[0].complete);
});

test('regione di diamante: completa e ogni Mc aperto verificato; i chiusi non la bloccano', () => {
  const a = mc({ region: 'Molise' });
  const b = mc({ region: 'Molise' });
  const closed = mc({ region: 'Molise', opened: false });
  const list = [a, b, closed];
  // complete, one of the two open ones verified: gold
  let s = regionSummaries(list, [verified(a), visit(b), visit(closed)])[0];
  assert.deepEqual([s.verified, s.verifiable], [1, 2]);
  assert.equal(regionTier(s, true), 'gold');
  // both open ones verified, the closed one only visited: diamond
  s = regionSummaries(list, [verified(a), verified(b), visit(closed)])[0];
  assert.equal(regionTier(s, true), 'diamond');
  // all verified but not complete (a new restaurant opened): not diamond, silver
  s = regionSummaries([...list, mc({ region: 'Molise' })], [verified(a), verified(b), visit(closed)])[0];
  assert.equal(regionTier(s, true), 'silver');
});

test('livelli: sono 12, con le soglie decise', () => {
  assert.deepEqual(
    LEVELS.map(l => l.min),
    [0, 5, 15, 30, 50, 80, 120, 180, 260, 380, 550, 800],
  );
  for (const l of LEVELS) assert.ok(l.name.length > 0 && l.icon);
});

test('sfondo di icone: la stessa icona non sta mai vicina a un altra uguale, e le usa tutte', () => {
  const slots = patternSlots();
  assert.equal(slots.length, COLS * 2);
  assert.equal(new Set(slots.map(s => s.name)).size, FOOD_ICONS.length);
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      if (slots[i].name === slots[j].name) {
        assert.ok(wrappedDistance(slots[i], slots[j]) >= MIN_SAME_DISTANCE, `${slots[i].name} troppo vicina`);
      }
    }
  }
  // Sempre lo stesso disegno a ogni apertura
  assert.deepEqual(patternSlots().map(s => s.name), patternSlots().map(s => s.name));
});

test('nomi delle figurine: i lunghi vanno su due righe, spezzati dopo il trattino o allo spazio', () => {
  assert.deepEqual(splitName('LAZIO'), ['LAZIO']);
  assert.deepEqual(splitName('EMILIA-ROMAGNA'), ['EMILIA-', 'ROMAGNA']);
  assert.deepEqual(splitName('TRENTINO-ALTO ADIGE'), ['TRENTINO-', 'ALTO ADIGE']);
  assert.deepEqual(splitName("VALLE D'AOSTA"), ['VALLE', "D'AOSTA"]);
  const fvg = splitName('FRIULI-VENEZIA GIULIA');
  assert.equal(fvg.length, 2);
  assert.ok(fvg.every(line => line.length <= 14));
});

test('punti nelle figurine: stanno dentro il contorno e sono sempre gli stessi', () => {
  const square = 'M0,0 L10,0 L10,10 L0,10 Z';
  const first = pointsInside(square, 10, 10, 8, 'x');
  assert.equal(first.length, 8);
  for (const [x, y] of first) assert.ok(x >= 0 && x <= 10 && y >= 0 && y <= 10);
  assert.deepEqual(first, pointsInside(square, 10, 10, 8, 'x'));
  assert.ok(pointInPolygon(5, 5, pathPoints(square)) && !pointInPolygon(15, 5, pathPoints(square)));
});

test('i timbri Ritorni contano i ritorni nello stesso posto e i posti in cui torni', () => {
  const m = mc();
  const back = (extra: number): Visit => ({ ...visit(m), checkins: Array.from({ length: extra }, (_, i) => 1_000_000 + i) });
  assert.ok(!done([m], [back(1)], 'RETURN_2'));
  assert.ok(done([m], [back(2)], 'RETURN_2'));
  assert.ok(!done([m], [back(4)], 'RETURN_5'));
  assert.ok(done([m], [back(5)], 'RETURN_5'));
  const many = (n: number) => Array.from({ length: n }, () => back(2));
  assert.ok(!done([m], many(9), 'RETURN_10'));
  assert.ok(done([m], many(10), 'RETURN_10'));
});

test('il timbro Ritmo vuole 4 settimane di fila con visite confermate dal GPS', () => {
  const m = mc();
  const week = (k: number) => new Date(2026, 0, 5 + 7 * k, 13).getTime();
  const gps = (...ks: number[]): Visit[] => ks.map(k => ({ ...verified(m, week(k)), verifiedAt: week(k) }));
  assert.ok(!done([m], gps(0, 1, 2), 'WEEKS_4'));
  assert.ok(done([m], gps(0, 1, 2, 3), 'WEEKS_4'));
  assert.ok(!done([m], gps(0, 1, 3, 4), 'WEEKS_4'), 'una settimana saltata rompe la serie');
  assert.ok(done([m], [{ ...visit(m), verified: true, verifiedAt: week(0), checkins: [week(1), week(2), week(3)] }], 'WEEKS_4'));
  assert.ok(!done([m], [0, 1, 2, 3].map(k => visit(m, week(k))), 'WEEKS_4'), 'le visite solo segnate non contano');
});


test('Fedelissimo, Pendolare e Pranzo e cena', () => {
  const m = mc();
  const back = (x: McDonald, extra: number): Visit => ({
    ...visit(x),
    checkins: Array.from({ length: extra }, (_, i) => 1_000_000 + i),
  });
  assert.ok(!done([m], [back(m, 9)], 'RETURN_PLACE_10'));
  assert.ok(done([m], [back(m, 10)], 'RETURN_PLACE_10'));

  const roma = [mc(), mc(), mc()];
  assert.ok(!done(roma, roma.slice(0, 2).map(x => back(x, 1)), 'COMMUTER'));
  assert.ok(done(roma, roma.map(x => back(x, 1)), 'COMMUTER'));
  const mixed = [mc(), mc(), mc({ city: 'Milano' })];
  assert.ok(!done(mixed, mixed.map(x => back(x, 1)), 'COMMUTER'), 'province diverse non si sommano');

  const day = new Date(2026, 2, 7, 12, 0).getTime();
  const H = 3600_000;
  assert.ok(!done([m], [{ ...visit(m, day), verified: true, verifiedAt: day }], 'LUNCH_DINNER'));
  assert.ok(done([m], [{ ...visit(m, day), verified: true, verifiedAt: day, checkins: [day + 6 * H] }], 'LUNCH_DINNER'));
  assert.ok(!done([m], [{ ...visit(m, day), verified: true, verifiedAt: day, checkins: [day + 30 * H] }], 'LUNCH_DINNER'));
});

console.log(`\n${passed} controlli superati.`);
