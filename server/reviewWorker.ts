import { parentPort } from 'node:worker_threads';
import { generateHandReview, type GenerateHandReviewParams } from './handReview';

parentPort?.on('message', (params: Omit<GenerateHandReviewParams, 'profiler'>) => {
  parentPort!.postMessage(generateHandReview(params));
});
