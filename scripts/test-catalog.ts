// Checks how open/closed restaurants count in the totals, and the colour of their map pin.
// Run with: npm run test:data
import assert from 'node:assert/strict';
import type { McDonald } from '../shared/types';
import { countedMcdonalds, isCounted, isNewlyAdded, visitedIdSet } from '../src/utils/catalog';
import { pinColor } from '../src/utils/mapMarkers';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  ok  ${name}`);
}

const mc = (id: string, extra: Partial<McDonald> = {}): McDonald => ({
  id, name: `McDonald's ${id}`, lat: 41, lon: 12, region: 'Lazio', city: 'Roma', address: 'Via Test 1, Roma', opened: true, ...extra,
});
const visit = (id: string) => ({ mcdonaldId: id });

console.log('Conteggio aperti / chiusi e popup');

const open = mc('open');
const openVisited = mc('openVisited');
const closedVisited = mc('closedVisited', { opened: false, closedAt: '2030-01-15' });
const closedUnvisited = mc('closedUnvisited', { opened: false, closedAt: '2030-01-15' });
const all = [open, openVisited, closedVisited, closedUnvisited];
const visits = [visit('openVisited'), visit('closedVisited')];

test('conta: aperti + chiusi visitati; non conta: chiusi mai visitati', () => {
  const visited = visitedIdSet(visits);
  assert.equal(isCounted(open, visited), true);
  assert.equal(isCounted(openVisited, visited), true);
  assert.equal(isCounted(closedVisited, visited), true);
  assert.equal(isCounted(closedUnvisited, visited), false);
});

test('il totale è 3 e le visite (2) non superano mai il totale', () => {
  const counted = countedMcdonalds(all, visits);
  assert.deepEqual(counted.map(m => m.id), ['open', 'openVisited', 'closedVisited']);
  const visitedInCounted = counted.filter(m => visitedIdSet(visits).has(m.id)).length;
  assert.equal(visitedInCounted, 2);
  assert.ok(visitedInCounted <= counted.length);
});

test('se un ristorante visitato chiude, i progressi non cambiano', () => {
  const before = countedMcdonalds([open, mc('willClose')], [visit('willClose')]);
  const after = countedMcdonalds([open, mc('willClose', { opened: false, closedAt: '2030-01-15' })], [visit('willClose')]);
  assert.equal(before.length, after.length);
});

test('se un ristorante NON visitato chiude, il totale scende di uno', () => {
  const before = countedMcdonalds([open, mc('willClose')], []);
  const after = countedMcdonalds([open, mc('willClose', { opened: false, closedAt: '2030-01-15' })], []);
  assert.equal(before.length - after.length, 1);
});

test('se "segni come non visitato" un chiuso, esce dal conteggio', () => {
  assert.equal(countedMcdonalds([closedVisited], [visit('closedVisited')]).length, 1);
  assert.equal(countedMcdonalds([closedVisited], []).length, 0);
});

// La scheda del ristorante selezionato (sostituisce il popup Leaflet, src/components/MapView.tsx) è JSX React: il
// nome del ristorante arriva come testo interpolato ({mc.name}), mai come stringa HTML costruita a mano, quindi
// React lo protegge sempre da solo. mapMarkers.ts non prende più in input testo libero: pinMarkup() riceve solo
// colore/booleani, quindi qui non c'è più nulla da proteggere da un nome malevolo.

test('"Nuovo" per 30 giorni dall\'aggiunta, poi sparisce; mai per chiusi o senza data', () => {
  const now = Date.parse('2030-02-01');
  assert.equal(isNewlyAdded(mc('a', { addedAt: '2030-01-20' }), now), true);
  assert.equal(isNewlyAdded(mc('b', { addedAt: '2029-12-01' }), now), false);
  assert.equal(isNewlyAdded(mc('c'), now), false);
  assert.equal(isNewlyAdded(mc('d', { addedAt: '2030-01-20', opened: false }), now), false);
  assert.equal(isNewlyAdded(mc('e', { addedAt: 'non-una-data' }), now), false);
});

test('colore del pin: grigio (chiuso), verde (visitato), rosso (da visitare)', () => {
  assert.equal(pinColor(closedVisited.opened, true), '#8A7A72');
  assert.equal(pinColor(openVisited.opened, true), '#1FA463');
  assert.equal(pinColor(open.opened, false), '#CC2318');
});

console.log(`\n${passed} controlli superati.`);
