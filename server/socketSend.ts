import { WebSocket } from 'ws';

// A slow client must reconnect to a fresh snapshot instead of accumulating stale turns.
export const MAX_SOCKET_BUFFER_BYTES = 1024 * 1024;
export function sendSocketJson(ws: WebSocket, payload: unknown): boolean {
  if (ws.readyState !== WebSocket.OPEN) return false;
  if (ws.bufferedAmount > MAX_SOCKET_BUFFER_BYTES) {
    ws.terminate();
    return false;
  }
  ws.send(JSON.stringify(payload));
  return true;
}
