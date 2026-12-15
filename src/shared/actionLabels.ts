import type { HandReplayAction, StreetPhase } from './types';

export interface ActionDetails {
  displayAction?: string;
  totalBet?: number;
  betLevel?: number;
  isAllIn?: boolean;
  isFullRaise?: boolean;
}

export function describeAction(
  history: HandReplayAction[],
  action: { street: StreetPhase; playerId: string; actionType: string; amountAdded: number } & ActionDetails
): ActionDetails & { actionLabel: string } {
  const streetActions = history.filter(item => item.street === action.street);
  const ownActions = streetActions.filter(item => item.playerId === action.playerId && item.actionType !== 'blind');
  const raises = streetActions.filter(item =>
    item.actionType === 'bet' || (item.actionType === 'raise' && item.isFullRaise !== false));
  const aggressive = action.actionType === 'raise' || action.actionType === 'bet';
  const level = (action.street === 'preflop' ? 1 : 0) + raises.length + (aggressive ? 1 : 0);
  let name = action.actionType.toUpperCase();
  if (action.actionType === 'raise') {
    name = action.isFullRaise === false ? 'RAISE' : level >= 3 ? level + '-BET' : 'RAISE';
  }
  const limped = ownActions.length === 1 && ownActions[0].displayAction === 'LIMP';
  const checked = ownActions.length === 1 && ownActions[0].actionType === 'check';
  if (limped && ['call', 'raise', 'fold'].includes(action.actionType)) {
    name = 'LIMP ' + action.actionType.toUpperCase();
  } else if (checked && ['call', 'raise', 'fold'].includes(action.actionType)) {
    name = 'CHECK ' + action.actionType.toUpperCase();
  } else if (action.street === 'preflop' && action.actionType === 'call' &&
    !streetActions.some(item => item.actionType === 'raise' || item.actionType === 'bet' || item.actionType === 'allin')) {
    name = 'LIMP';
  }
  const amount = aggressive ? (action.actionType === 'bet' ? ' ' : ' TO ') + action.totalBet : action.actionType === 'call' ? ' ' + action.amountAdded : '';
  return {
    displayAction: name,
    totalBet: action.totalBet,
    betLevel: aggressive ? (action.actionType === 'raise' && action.isFullRaise === false ? level - 1 : level) : undefined,
    isAllIn: action.isAllIn,
    isFullRaise: action.isFullRaise,
    actionLabel: name + amount + (action.isAllIn ? ' · ALL-IN' : '') +
      (action.isFullRaise === false ? ' · SHORT' : ''),
  };
}

// Older replays do not contain enough history to infer compound actions.
export function englishActionLabel(label: string): string {
  return label.replace(/离开弃牌/g, 'FOLD').replace(/退回超额|退还/g, 'REFUND')
    .replace(/加注至/g, 'RAISE TO').replace(/加注/g, 'RAISE')
    .replace(/下注/g, 'BET').replace(/跟注/g, 'CALL')
    .replace(/让牌|过牌/g, 'CHECK').replace(/弃牌/g, 'FOLD')
    .replace(/小盲/g, 'SB').replace(/大盲/g, 'BB')
    .replace(/全下/g, ' ALL-IN').replace(/亮牌/g, 'SHOW')
    .replace(/补充筹码/g, 'REBUY').replace(/\s+/g, ' ').trim();
}

export function actionKind(label: string): string {
  const text = englishActionLabel(label);
  if (/REFUND/.test(text)) return 'refund';
  if (/FOLD/.test(text)) return 'fold';
  if (/CALL|LIMP$|LIMP \d/.test(text)) return 'call';
  if (/RAISE|\d-BET/.test(text)) return 'raise';
  if (/BET/.test(text)) return 'bet';
  if (/SB|BB/.test(text)) return 'blind';
  if (/SHOW/.test(text)) return 'reveal';
  if (/ALL-IN/.test(text)) return 'allin';
  return 'check';
}

// Explicit wording can recover the action behind legacy all-in records.
export function replayActionType(actionType: string | undefined, label: string): string {
  const type = actionType?.trim();
  if (type && type !== 'allin') return type;
  const inferred = actionKind(label);
  if (type === 'allin' && !['call', 'bet', 'raise'].includes(inferred)) return type;
  return inferred;
}
