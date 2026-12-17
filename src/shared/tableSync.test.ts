import test from 'node:test';
import assert from 'node:assert/strict';
import { HistoryDeltaEncoder, mergeHistory } from './tableSync';
import { addPlayerToTable, applyPlayerAction, createTableState, sanitizeTableForPlayer, startNewHand, revealPlayerCards } from './pokerEngine';
import type { HandReplayRecord } from './types';

test('history deltas reconstruct 60 hands, evict old hands and preserve private cards', () => {
  const table = createTableState('DELTA', 10, 20, 100000);
  for (let i = 0; i < 3; i++) addPlayerToTable(table, { id: `p${i}`, name: `Player ${i}`, chips: 100000 });
  const encoder = new HistoryDeltaEncoder();
  let received: HandReplayRecord[] = [];
  for (let hand = 0; hand < 60; hand++) {
    startNewHand(table);
    while (table.phase !== 'showdown') {
      assert.equal(applyPlayerAction(table, table.currentTurnPlayerId!, { type: 'fold' }).ok, true);
    }
    const full = sanitizeTableForPlayer(table, 'p0').analytics.handHistory;
    const patch = encoder.encode(full);
    assert.equal(patch.records.length, 1);
    assert.equal(patch.reset, hand === 0);
    received = mergeHistory(received, patch);
    assert.deepEqual(received, full);
    assert.strictEqual(mergeHistory(received), received);
    for (const record of received) for (const player of record.players) {
      if (player.id !== 'p0' && !player.revealed) assert.equal(player.holeCards, null);
    }
  }
  assert.equal(received.length, 50);
  assert.equal(received[0].handNumber, 11);
  const player = table.players.find(p => p.id !== 'p0')!;
  assert.equal(revealPlayerCards(table, player.id).ok, true);
  const revealed = sanitizeTableForPlayer(table, 'p0').analytics.handHistory;
  const revealPatch = encoder.encode(revealed);
  assert.equal(revealPatch.records.length, 1);
  assert.deepEqual(mergeHistory(received, revealPatch), revealed);
  const reconnected = new HistoryDeltaEncoder().encode(revealed);
  assert.equal(reconnected.reset, true);
  assert.deepEqual(mergeHistory([], reconnected), revealed);
  assert.deepEqual(mergeHistory(received, new HistoryDeltaEncoder().encode([])), []);
  assert.deepEqual(sanitizeTableForPlayer(table, 'p0', false).analytics.handHistory, []);
});

test('incomplete history patches require a fresh connection', () => {
  assert.throws(() => mergeHistory([], { reset: false, order: [1], records: [] }), /reconnect/);
});
