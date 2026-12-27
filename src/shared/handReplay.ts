import { englishActionLabel, replayActionType } from './actionLabels';
import type { HandReplayRecord, PotTimelinePoint, StreetPhase } from './types';

/** Checks and folds live in actions. Refunds in older hands only live in potTimeline. */
export function replayTimeline(record: HandReplayRecord): PotTimelinePoint[] {
  if (!record.actions?.length) return record.potTimeline ?? [];
  const points = record.actions.map((act, idx) => ({
    step: idx + 1,
    street: act.street,
    actorId: act.playerId,
    actorName: act.playerName,
    actionType: act.actionType || /CHECK|CALL|BET|RAISE|FOLD|LIMP|REFUND|ALL-IN|SB|BB/.test(englishActionLabel(act.actionLabel))
      ? replayActionType(act.actionType, act.actionLabel) : 'unknown',
    actionLabel: act.actionLabel,
    amountAdded: act.amountAdded,
    potAfter: act.potAfter,
    timestamp: act.timestamp,
  }));
  if (!points.some(p => p.actionType === 'refund')) {
    for (const p of record.potTimeline ?? []) {
      if (p.actionType === 'refund') points.push({ ...p, step: points.length + 1 });
    }
  }
  return points;
}

/** Consecutive earlier streets bet by the same opponent. A check-through breaks the sequence. */
export function priorBarrels(points: PotTimelinePoint[], street: StreetPhase, bettor?: string): number {
  if (!bettor || (street !== 'turn' && street !== 'river')) return 0;
  const betOn = (s: StreetPhase) => points.some(p => p.street === s && p.actorId === bettor &&
    (p.actionType === 'bet' || p.actionType === 'raise'));
  if (street === 'river' && !betOn('turn')) return 0;
  return Number(street === 'river') + Number(betOn('flop'));
}

/** Rebuild the betting state from contributions, without consulting future folds or hole cards. */
export function replayHand(record: HandReplayRecord) {
  const bb = record.bigBlind || 20;
  const seats = new Map(record.players.map(p => [p.id, p.seatIndex]));
  const stacks = new Map(record.players.map(p => [p.id, p.chipsAfter - p.netChange]));
  const active = new Set(stacks.keys());
  const invested = new Map<string, number>();
  const committed = new Map<string, number>();
  const acted = new Set<string>();
  const voluntary = new Set<string>();
  const checked = new Set<string>();
  let street: StreetPhase = 'preflop';
  let pot = 0;
  let bet = record.players.length > 2 ? bb : 0;
  let raises = 0;
  let lastFullBet = bet;
  let minRaise = bb;
  let aggressor: string | undefined;
  let bettor: string | undefined;
  const order = [...seats.values()].sort((a, b) => a - b);
  const button = order.indexOf(record.dealerSeatIndex ?? -1);
  const relativeSeat = (id: string) => (order.indexOf(seats.get(id) ?? -1) - button - 1 + order.length) % order.length;

  const timeline = replayTimeline(record);
  return timeline.map(point => {
    const { actorId: id, amountAdded: delta } = point;
    if (point.street !== street) {
      street = point.street;
      bet = raises = lastFullBet = 0;
      minRaise = bb;
      bettor = undefined;
      committed.clear();
      acted.clear();
      checked.clear();
    }
    const paid = committed.get(id) ?? 0;
    const stack = stacks.get(id) ?? 0;
    const total = paid + stack;
    const opponents = [...active].filter(other => other !== id);
    const capacity = (other: string) => (committed.get(other) ?? 0) + (stacks.get(other) ?? 0);
    const maxOther = Math.max(0, ...opponents.map(capacity));
    const toCall = Math.min(stack, Math.max(0, bet - paid));
    // Do not count chips above the caller's cap in the pot they can win.
    const cap = (invested.get(id) ?? 0) + toCall;
    const excess = [...invested.values()].reduce((sum, chips) => sum + Math.max(0, chips - cap), 0);
    const actionType = point.actionType === 'allin' && paid + delta <= bet ? 'call' : point.actionType;
    const snapshot = {
      pt: { ...point, actionType },
      potBefore: pot,
      contestablePot: Math.max(0, pot - excess),
      stack,
      paid,
      toCall,
      effectiveStack: Math.min(total, maxOther),
      bet,
      raises,
      heroIsPfa: aggressor === id,
      context: {
        canRaise: total > bet && maxOther > bet && !acted.has(id),
        coldFacingThreeBet: street === 'preflop' && raises === 2 && !voluntary.has(id),
        activeOpponents: opponents.length,
        inPosition: opponents.every(other => (stacks.get(other) ?? 0) === 0 || relativeSeat(other) < relativeSeat(id)),
        isDonkSpot: street === 'flop' && bet === 0 && !!aggressor && active.has(aggressor) &&
          (stacks.get(aggressor) ?? 0) > 0 && relativeSeat(id) < relativeSeat(aggressor),
        priorBarrels: priorBarrels(timeline, street, bettor),
        checkedBeforeBet: checked.has(id) && paid === 0 && bet > 0,
      },
    };

    if (actionType === 'fold') active.delete(id);
    if (actionType === 'check') checked.add(id);
    if (delta) {
      invested.set(id, (invested.get(id) ?? 0) + delta);
      stacks.set(id, Math.max(0, stack - delta));
      committed.set(id, paid + delta);
      if (actionType === 'blind') {
        bet = lastFullBet = Math.max(bet, paid + delta);
      } else if (paid + delta > bet && delta > 0) {
        const increment = paid + delta - lastFullBet;
        if (increment >= minRaise) {
          minRaise = increment;
          lastFullBet = paid + delta;
          acted.clear();
          raises++;
        }
        bet = paid + delta;
        bettor = id;
        if (street === 'preflop') aggressor = id;
      }
    }
    if (actionType !== 'blind' && actionType !== 'refund') {
      acted.add(id);
      voluntary.add(id);
    }
    pot = point.potAfter;
    return snapshot;
  });
}
