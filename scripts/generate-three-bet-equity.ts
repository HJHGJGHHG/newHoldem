// Run with npm exec -- tsx scripts/generate-three-bet-equity.ts from the repository root.
import { writeFileSync } from 'node:fs';
import { evaluateCardsFast } from '../server/gtoRanges';
import { parseRangeSpec } from '../src/shared/gtoPreflopRanges';

// Locally specified 3-bet ranges. We sample each legal suit combination at its
// indicated weight, then run out a uniform board with both hands removed.
const ranges = [
  'AA-JJ,AKs,AKo,AQs:0.7,TT:0.4,AQo:0.25,A5s:0.35,KQs:0.3',
  'AA-TT,99:0.4,AKs-AJs,AKo-AQo,KQs,A5s-A4s:0.65,ATs:0.55,KJs:0.55,QJs:0.4,T9s:0.3,76s:0.3',
  'AA-99,88-77:0.5,AKs-ATs,A9s-A6s:0.45,A5s-A2s:0.75,AKo-AJo,ATo:0.35,KQs-KTs,QJs-QTs,JTs,KQo:0.65,T9s-65s:0.65',
].map(parseRangeSpec);
const ranks = '23456789TJQKA';
const trials = 32768;
const data: Record<string, number[]> = {};
let seed = 416829;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}

function key(a: number, b: number) {
  const hi = Math.max(a % 13, b % 13), lo = Math.min(a % 13, b % 13);
  return ranks[hi] + ranks[lo] + (hi === lo ? '' : Math.floor(a / 13) === Math.floor(b / 13) ? 's' : 'o');
}

function equity(a: number, b: number, weights: Map<string, number>) {
  const hero = new Int32Array(7), villain = new Int32Array(7);
  hero[0] = a;
  hero[1] = b;
  const combos: { x: number; y: number; sum: number }[] = [];
  let total = 0;
  for (let x = 0; x < 52; x++) for (let y = x + 1; y < 52; y++) {
    if (x === a || y === a || x === b || y === b) continue;
    const weight = weights.get(key(x, y));
    if (!weight) continue;
    total += weight;
    combos.push({ x, y, sum: total });
  }
  let index = 0, wins = 0;
  for (let i = 0; i < trials; i++) {
    const target = (i + random()) * total / trials;
    while (combos[index].sum < target) index++;
    const { x, y } = combos[index];
    villain[0] = x;
    villain[1] = y;
    for (let slot = 2; slot < 7; slot++) {
      let card: number;
      do { card = Math.floor(52 * random()); }
      while (card === x || card === y || hero.lastIndexOf(card, slot - 1) >= 0);
      hero[slot] = villain[slot] = card;
    }
    wins += (1 + Math.sign(evaluateCardsFast(hero, 7) - evaluateCardsFast(villain, 7))) / 2;
  }
  return Math.round(1000 * wins / trials);
}

for (let hi = 12; hi >= 0; hi--) for (let lo = hi; lo >= 0; lo--) {
  for (const b of hi === lo ? [lo + 13] : [lo, lo + 13]) {
    data[key(hi, b)] = ranges.map(range => equity(hi, b, range));
  }
}
writeFileSync('src/shared/threeBetEquity.json', JSON.stringify(data, null, 0).replace(/\],/g, '],\n') + '\n');
