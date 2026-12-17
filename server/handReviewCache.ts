import { createHash } from 'node:crypto';
import { generateHandReview } from './handReview';

type Params = Parameters<typeof generateHandReview>[0];
/** Bounded, per-room cache. Keys include sanitized cards, hero identity and current profiler reads. */
export class HandReviewCache {
  private entries = new Map<string, ReturnType<typeof generateHandReview>>();
  constructor(private readonly capacity = 128) {}

  get(params: Params): ReturnType<typeof generateHandReview> {
    const { record, heroId, startingChips, profiler } = params;
    const reads = profiler ? record.players.map(p => profiler.getOpponentRead(p.id)) : null;
    const key = createHash('sha256').update(JSON.stringify({ record, heroId, startingChips, reads })).digest('hex');
    if (this.entries.has(key)) {
      const report = this.entries.get(key)!;
      this.entries.delete(key);
      this.entries.set(key, report);
      return report;
    }
    const report = generateHandReview(params);
    this.entries.set(key, report);
    while (this.entries.size > this.capacity) this.entries.delete(this.entries.keys().next().value!);
    return report;
  }
}
