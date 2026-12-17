import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { MAX_SOCKET_BUFFER_BYTES, sendSocketJson } from './socketSend';

test('slow sockets are terminated before queuing another stale message', () => {
  let sent = 0, terminated = 0;
  const ws = { readyState: WebSocket.OPEN, bufferedAmount: 0,
    send: () => sent++, terminate: () => terminated++ };
  assert.equal(sendSocketJson(ws as unknown as WebSocket, { type: 'pong' }), true);
  ws.bufferedAmount = MAX_SOCKET_BUFFER_BYTES + 1;
  assert.equal(sendSocketJson(ws as unknown as WebSocket, { type: 'pong' }), false);
  assert.equal(sent, 1);
  assert.equal(terminated, 1);
});
