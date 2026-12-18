import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePreAction } from './preAction';
import type { AvailableActions } from './types';
const base: AvailableActions = { canFold: true, canCheck: false, canCall: true, callAmount: 20,
  canRaise: true, isOpeningBet: false, minRaiseTo: 40, maxRaiseTo: 2000 };
test('both pre-actions check when checking is free', () => {
  for (const choice of ['check-call', 'check-fold'] as const)
    assert.deepEqual(resolvePreAction(choice, { ...base, canCheck: true, canCall: false }), { type: 'check' });
});
test('facing bets, call and fold follow the selected choice including all-in calls', () => {
  for (const callAmount of [20, 100, 2000]) {
    assert.deepEqual(resolvePreAction('check-call', { ...base, callAmount }), { type: 'call' });
    assert.deepEqual(resolvePreAction('check-fold', { ...base, callAmount }), { type: 'fold' });
  }
  assert.equal(resolvePreAction('check-call', { ...base, canCall: false }), null);
  assert.equal(resolvePreAction('check-fold', { ...base, canFold: false }), null);
});
