import type { AvailableActions, PlayerAction } from './types';
export type PreAction = 'check-call' | 'check-fold';
export function resolvePreAction(choice: PreAction, available: AvailableActions): PlayerAction | null {
  if (available.canCheck) return { type: 'check' };
  if (choice === 'check-call' && available.canCall) return { type: 'call' };
  if (choice === 'check-fold' && available.canFold) return { type: 'fold' };
  return null;
}
