import type { AvailableActions } from './types';

export function getBetPresets(available: AvailableActions | null, pot: number, myCurrentBet: number) {
  const min = available?.minRaiseTo ?? 0;
  const max = available?.maxRaiseTo ?? 0;
  if (!available?.canRaise || max <= min) return [];
  const callToMatch = available.callAmount;
  const potAfterCall = pot + callToMatch;
  const baseAfterCall = myCurrentBet + callToMatch;

  const calcFractionTarget = (fraction: number) => {
    const raw = available.isOpeningBet
      ? Math.round(pot * fraction)
      : baseAfterCall + Math.round(potAfterCall * fraction);
    return Math.max(min, Math.min(max, raw));
  };

  const candidates: Array<{ id: string; label: string; amount: number; accent?: boolean }> = [
    { id: 'min', label: 'MIN', amount: min },
    { id: 'third', label: '1/3', amount: calcFractionTarget(1 / 3) },
    { id: 'half', label: '1/2', amount: calcFractionTarget(0.5) },
    { id: 'twothirds', label: '2/3', amount: calcFractionTarget(2 / 3) },
    { id: 'pot', label: 'POT', amount: calcFractionTarget(1) },
    { id: 'allin', label: 'ALL-IN', amount: max, accent: true },
  ];

  const seen = new Set<number>();
  const deduped: typeof candidates = [];
  for (const item of candidates) {
    if (item.id !== 'allin' && seen.has(item.amount)) continue;
    if (item.id === 'allin' && seen.has(item.amount)) {
      const idx = deduped.findIndex((d) => d.amount === item.amount);
      if (idx >= 0) deduped.splice(idx, 1);
    }
    seen.add(item.amount);
    deduped.push(item);
  }
  return deduped;
}

const compactAmount = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 2,
});

export function formatPresetAmount(amount: number): string {
  return amount >= 1000 ? compactAmount.format(amount) : String(amount);
}
