import type { Suit } from '../shared/types';

// Shared by DOM/SVG cards and canvas textures so every view uses the same deck.
export const SUIT_COLORS: Record<Suit, string> = {
  spades: '#12151B',
  hearts: '#C61D28',
  clubs: '#15803D',
  diamonds: '#EA580C',
};
