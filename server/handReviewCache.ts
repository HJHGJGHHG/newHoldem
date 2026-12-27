import { createHash } from 'node:crypto';
import { solveReview } from './reviewQueue';
import { buildSessionProfileContext, generateHandReview } from './handReview';

type Params = Parameters<typeof generateHandReview>[0];
type Report = ReturnType<typeof generateHandReview>;

/** Only sanitized, hand-specific inputs enter the scoring cache. Live reads are attached afterwards. */
export class HandReviewCache {
  private entries = new Map<string, Promise<Report>>();
  constructor(private readonly capacity = 128) {}

  async get(params: Params): Promise<Report> {
    const { record, heroId, startingChips, profiler } = params;
    const job = { record, heroId, startingChips };
    const key = createHash('sha256').update(JSON.stringify(job)).digest('hex');
    const existing = this.entries.get(key);
    const result = existing ?? solveReview(job);
    this.entries.delete(key);
    this.entries.set(key, result);
    while (this.entries.size > this.capacity) this.entries.delete(this.entries.keys().next().value!);
    let report: Report;
    try { report = await result; } catch (error) {
      if (this.entries.get(key) === result) this.entries.delete(key);
      throw error;
    }
    if (!report || !profiler) return report;
    const decisions = report.streets.flatMap(street => street.heroDecisions);
    const context = buildSessionProfileContext(record, heroId, decisions, profiler);
    return { ...report, sessionProfileContext: context,
      lessonsLearned: [...report.lessonsLearned, ...(context?.exploitativeNotes ?? []).slice(0, 1)].slice(0, 4) };
  }
}
