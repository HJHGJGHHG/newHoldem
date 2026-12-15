import { getGtoPreflopMixForKey, type GtoPosition } from './gtoPreflopRanges';

export const QUICK_POSITIONS: GtoPosition[] = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
const RANKS = 'AKQJT98765432';

export function buildPreflopReference(position: GtoPosition, facingRaises: number, headsUp: boolean) {
  return [...RANKS].flatMap((rowRank, row) => [...RANKS].map((colRank, col) => {
    const hand = row === col ? rowRank + colRank
      : row < col ? rowRank + colRank + 's' : colRank + rowRank + 'o';
    const canCheck = position === 'BB' && facingRaises === 0;
    const mix = getGtoPreflopMixForKey({
      handKey: hand, position, facingRaises, facingBetBB: [1, 2.5, 8][facingRaises],
      effectiveStackBB: 100, isHeadsUp: headsUp, canCheck,
    });
    const raise = Math.round(mix.raise * 100);
    const passive = Math.min(100 - raise, Math.round(mix.call * 100));
    return { hand, raise, call: canCheck ? 0 : passive, check: canCheck ? passive : 0,
      fold: 100 - raise - passive };
  }));
}
