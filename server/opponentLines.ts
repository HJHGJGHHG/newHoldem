import type { HandReplayAction, OpponentLine, StreetPhase, ThreeBetDefense } from '../src/shared/types';
import { normalizeToGtoPosition } from '../src/shared/gtoPreflopRanges';

// The button must be the first player with the opportunity to cold-call the
// open after intervening folds. Later streets retain this original context.
export function buttonOpenRaiser(actions: HandReplayAction[], buttonId: string) {
  let opener: string | undefined;
  for (const action of actions) {
    if (action.street !== 'preflop') break;
    if (action.playerId === buttonId) return opener;
    if (action.actionType === 'fold' || action.actionType === 'blind') continue;
    if (opener || action.actionType !== 'raise' || action.isFullRaise === false ||
        action.isAllIn || /all-in|全下/i.test(action.actionLabel)) return undefined;
    opener = action.playerId;
  }
  return opener;
}

// Only a six-handed, unopened pot with one full re-raise and no third
// player invested voluntarily. Blinds may contribute to either raise.
export function originalOpenerDefense(actions: HandReplayAction[], hero: string,
  positions: Map<string, string>, bb: number): ThreeBetDefense | undefined {
  if (positions.size !== 6 || bb <= 0) return undefined;
  const paid = new Map<string, number>();
  let openBB = 0;
  let spot: ThreeBetDefense | undefined;
  for (const a of actions) {
    if (a.street !== 'preflop') return undefined;
    const total = (paid.get(a.playerId) ?? 0) + a.amountAdded;
    paid.set(a.playerId, total);
    if (a.actionType === 'blind' || a.actionType === 'fold') continue;
    if (a.actionType !== 'raise' || a.isFullRaise === false || a.isAllIn ||
        /all-in|全下/i.test(a.actionLabel)) return undefined;
    if (!openBB && a.playerId === hero) openBB = total / bb;
    else if (openBB && !spot && a.playerId !== hero && total / bb >= 2 * openBB - 1) {
      const label = positions.get(a.playerId);
      if (!label) return undefined;
      spot = { openBB, raiseBB: total / bb, raiser: normalizeToGtoPosition(label) };
    } else return undefined;
  }
  return spot;
}

// Use only public actions before the decision. In particular the final list
// of folded players in a replay is not the list of live opponents now.
export function opponentLines(
  positions: Map<string, string>, hero: string, actions: HandReplayAction[], street: StreetPhase,
  bigBlind: number, depthBB: number,
) {
  const lines = new Map<string, OpponentLine>();
  for (const [id, position] of positions) {
    lines.set(id, {
      depthBB: Math.round(depthBB * 10) / 10, facingBB: [],
      position: normalizeToGtoPosition(position), headsUp: positions.size === 2, preflop: [],
    });
  }
  const button = [...lines.entries()].find(([, line]) => line.position === 'BTN');
  if (button) {
    const openerId = buttonOpenRaiser(actions, button[0]);
    if (openerId) button[1].buttonOpenPosition = lines.get(openerId)?.position;
  }
  let raises = 0;
  let opener: OpponentLine['position'] | undefined;
  let current: StreetPhase = 'preflop';
  const paid = new Map<string, number>();
  let bet = 0;
  for (const { playerId, actionType, street: round, amountAdded, potAfter } of actions) {
    if (current !== round) {
      current = round;
      paid.clear();
      bet = 0;
    }
    const total = (paid.get(playerId) ?? 0) + amountAdded;
    const action = actionType === 'allin' && total <= bet ? 'call' : actionType;
    const previous = bet;
    paid.set(playerId, total);
    bet = Math.max(bet, total);
    if (action === 'fold') lines.delete(playerId);
    const line = lines.get(playerId);
    if (round === 'preflop') {
      if (action === 'raise' || action === 'bet' || action === 'allin') {
        if (!raises) opener = line?.position;
        line?.facingBB?.push(Math.max(1, previous / bigBlind));
        line?.preflop.push(raises === 0 ? 'open' : raises === 1 ? 'threeBet' : 'fourBet');
        raises++;
      } else if (action === 'call' && raises > 0) {
        line?.facingBB?.push(Math.max(1, previous / bigBlind));
        line?.preflop.push(raises === 1 ? 'flat' : raises === 2 ? 'call3' : 'call4');
      }
    } else if (line && round !== street && (round === 'flop' || round === 'turn')) {
      if (amountAdded > 0 && action !== 'refund') {
        const size = Math.min(5, amountAdded / Math.max(1, potAfter - amountAdded));
        if (round === 'flop') {
          line.flopSize = size;
          if (total > previous && previous > 0) line.flopRaised = true;
        } else {
          line.turnSize = size;
          if (total > previous && previous > 0) line.turnRaised = true;
        }
      }
      if (action === 'bet' || action === 'raise' || action === 'allin') line[round] = 'bet';
      else if (action === 'call' || action === 'check') line[round] = action;
    }
  }
  for (const line of lines.values()) line.opener = opener;
  const heroLine = lines.get(hero);
  lines.delete(hero);
  const threeBetDefense = street === 'preflop' && lines.size === 1
    ? originalOpenerDefense(actions, hero, positions, bigBlind) : undefined;
  return { heroLine, opponentLines: Array.from(lines.values()), threeBetDefense };
}

export function parseOpponentLines(raw: unknown, street: StreetPhase): OpponentLine[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const action = (v: unknown) => v === 'bet' || v === 'call' || v === 'check' ? v : undefined;
  const finite = (n: unknown, max: number) =>
    typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : undefined;
  return raw.slice(0, 5).map((line): OpponentLine => ({
    position: normalizeToGtoPosition(typeof line?.position === 'string' ? line.position : 'BTN'),
    headsUp: line?.headsUp === true,
    depthBB: finite(line?.depthBB, 5000),
    facingBB: Array.isArray(line?.facingBB) ? line.facingBB.slice(0, 6).map((n: unknown) => finite(n, 5000) ?? 1) : undefined,
    buttonOpenPosition: ['UTG', 'HJ', 'CO'].includes(line?.buttonOpenPosition) ? line.buttonOpenPosition : undefined,
    opener: typeof line?.opener === 'string' ? normalizeToGtoPosition(line.opener) : undefined,
    flopSize: finite(line?.flopSize, 5), turnSize: finite(line?.turnSize, 5),
    flopRaised: line?.flopRaised === true, turnRaised: line?.turnRaised === true,
    preflop: Array.isArray(line?.preflop) ? line.preflop.slice(0, 6).filter((a: unknown) =>
      a === 'open' || a === 'threeBet' || a === 'fourBet' || a === 'flat' || a === 'call3' || a === 'call4') : [],
    flop: street === 'turn' || street === 'river' ? action(line?.flop) : undefined,
    turn: street === 'river' ? action(line?.turn) : undefined,
  }));
}
