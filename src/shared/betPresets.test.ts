import test from 'node:test';
import assert from 'node:assert/strict';
import { getBetPresets } from './betPresets';
import type { AvailableActions } from './types';

test('one-third pot opens at 40 into 120 and raises to 80 facing 30 into 120', () => {
  const available = { canRaise: true, isOpeningBet: true, minRaiseTo: 20, maxRaiseTo: 2000, callAmount: 0 } as AvailableActions;
  assert.equal(getBetPresets(available, 120, 0).find(p => p.id === 'third')?.amount, 40);
  const facingBet = { ...available, isOpeningBet: false, minRaiseTo: 60, callAmount: 30 };
  assert.equal(getBetPresets(facingBet, 120, 0).find(p => p.id === 'third')?.amount, 80);
  const short = getBetPresets({ ...available, maxRaiseTo: 25 }, 120, 0);
  assert.ok(short.every(p => p.amount >= 20 && p.amount <= 25));
  assert.equal(new Set(short.map(p => p.amount)).size, short.length);
  assert.equal(short.at(-1)?.id, 'allin');
});

import { actionKind, englishActionLabel } from './actionLabels';

test('legacy replay labels retain basic actions without inventing a limp or bet level', () => {
  assert.equal(englishActionLabel('跟注 40'), 'CALL 40');
  assert.equal(englishActionLabel('加注至 180'), 'RAISE TO 180');
  assert.equal(actionKind('CALL 40 · ALL-IN'), 'call');
  assert.equal(actionKind('3-BET TO 180 · ALL-IN'), 'raise');
  assert.equal(actionKind('退回超额 40'), 'refund');
});
