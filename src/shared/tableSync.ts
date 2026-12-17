import type { ClientTableView, HandReplayRecord } from './types';

export interface HistoryPatch {
  reset: boolean;
  order: number[];
  records: HandReplayRecord[];
}
export type LiveTableView = Omit<ClientTableView, 'analytics'> & {
  analytics: Omit<ClientTableView['analytics'], 'handHistory'>;
};

/** One encoder per authenticated connection. Never share private histories between seats. */
export class HistoryDeltaEncoder {
  private previous: Map<number, string> | null = null;

  encode(history: HandReplayRecord[]): HistoryPatch {
    const next = new Map<number, string>();
    const records: HandReplayRecord[] = [];
    for (const record of history) {
      const serialized = JSON.stringify(record);
      next.set(record.handNumber, serialized);
      if (this.previous?.get(record.handNumber) !== serialized) records.push(record);
    }
    const patch = { reset: this.previous === null, order: history.map(h => h.handNumber), records };
    this.previous = next;
    return patch;
  }
}

/** Preserve the history reference on ordinary actions; apply reveals and eviction atomically. */
export function mergeHistory(previous: HandReplayRecord[], patch?: HistoryPatch): HandReplayRecord[] {
  if (!patch) return previous;
  const byHand = new Map((patch.reset ? [] : previous).map(h => [h.handNumber, h]));
  for (const record of patch.records) byHand.set(record.handNumber, record);
  return patch.order.map(n => {
    const record = byHand.get(n);
    if (!record) throw new Error('Missing hand history; reconnect required');
    return record;
  });
}
