import type { BotPersonality } from './botAi';

interface DefenseSpot {
  key: string;
  raise: number;
  call: number;
  facingOpen: boolean;
  buttonSingleOpen?: boolean;
  raiseToBB: number;
  openToBB: number;
  potOdds: number;
  spr: number;
  inPosition: boolean;
  cold: boolean;
  facingFourBet: boolean;
  extraPressure: number;
  style: BotPersonality['name'];
}

// Relative sensitivity of marginal calls to a worse price.
const sensitivity = { tag: 1.18, lag: .92, balanced: .95, gto_pro: 1, calling_station: .70 };
const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(high, x));

export function pricePreflopDefense(s: DefenseSpot) {
  const premium = ['AA', 'KK'].includes(s.key);
  if (premium) return { raise: s.raise, call: 1 - s.raise };
  const pair = s.key.length === 2;
  const suited = s.key.endsWith('s');
  const strong = ['QQ', 'JJ', 'AKs', 'AKo', 'AQs'].includes(s.key);
  const speculative = !strong && (pair || suited);
  const reference = s.facingFourBet ? 2.35 : s.facingOpen ? 2.5 : 3.5;
  const multiple = s.facingOpen ? s.raiseToBB : s.raiseToBB / Math.max(1, s.openToBB);
  const price = Math.log2(multiple / reference);
  // The button chart already includes two live blinds. A 2.5 BB cold-call
  // needs 2.5 / (2.5 + 2.5 + 1.5) equity before postflop realization.
  const referenceOdds = s.buttonSingleOpen ? 2.5 / 6.5 : s.facingOpen ? .30 : .34;
  const oddsPenalty = (s.potOdds - referenceOdds) * 1.6;
  const shallow = clamp((5 - s.spr) / 5, 0, 1);
  const pressure = price * .80 + s.extraPressure + oddsPenalty + (s.buttonSingleOpen ? 0 : s.inPosition ? -.06 : .12)
    + (s.cold ? .35 : 0) + shallow * (speculative ? .65 : .15);
  const elasticity = strong ? .38 : pair ? .86 : suited ? 1 : 1.22;
  const callScale = Math.exp(-pressure * elasticity * sensitivity[s.style]);
  const blocker = suited && s.key.startsWith('A') && !strong;
  const cheapBluff = blocker && !s.facingFourBet && s.style === 'lag' && s.spr > 2
    ? .06 * clamp(1 - price, 0, 1) : 0;
  const raise = clamp(s.raise * Math.exp(-Math.max(0, pressure) * (strong ? .16 : .85)) + cheapBluff, 0, 1);
  return { raise, call: clamp(s.call * callScale, 0, 1 - raise) };
}
