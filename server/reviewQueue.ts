import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import type { GenerateHandReviewParams } from './handReview';
import type { HandReviewReport } from '../src/shared/types';

type Job = Omit<GenerateHandReviewParams, 'profiler'>;
let worker: Worker | undefined;
let tail = Promise.resolve();
let pending = 0;

// Use one separate worker so browsing old hands cannot fill the live decision queue.
export async function solveReview(job: Job): Promise<HandReviewReport | null> {
  if (pending >= 32) throw Object.assign(new Error('复盘队列繁忙，请稍后重试'), { status: 503 });
  pending++;
  const result = tail.then(() => new Promise<HandReviewReport | null>((resolve, reject) => {
    if (!worker) {
      const dev = import.meta.url.endsWith('.ts');
      worker = dev
        ? new Worker("require('tsx/cjs'); require(" + JSON.stringify(fileURLToPath(new URL('./reviewWorker.ts', import.meta.url))) + ")", { eval: true, execArgv: [] })
        : new Worker(new URL('./review-worker.mjs', import.meta.url), { execArgv: [] });
    }
    const current = worker;
    const cleanup = () => {
      clearTimeout(timer);
      current.off('message', success);
      current.off('error', failure);
      current.off('exit', exit);
    };
    const success = (report: HandReviewReport | null) => {
      cleanup();
      current.unref();
      resolve(report);
    };
    const failure = (error: Error) => {
      cleanup();
      worker = undefined;
      void current.terminate();
      reject(error);
    };
    const exit = () => failure(new Error('复盘工作线程退出'));
    const timer = setTimeout(() => failure(new Error('单手复盘超时')), 30_000);
    current.ref();
    current.once('message', success).once('error', failure).once('exit', exit);
    try { current.postMessage(job); } catch (error) { failure(error as Error); }
  }));
  tail = result.then(() => {}, () => {});
  try { return await result; } finally { pending--; }
}
