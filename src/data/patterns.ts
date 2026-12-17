import type { Pattern, PatternId } from '../types';

export const PATTERNS: Record<PatternId, Pattern> = {
  ew: {
    id: 'ew',
    label: 'ew at the end',
    heart: 'ew',
    rule: 'e and w team up to say /oo/ at the end of a word.',
    chunkDistractors: ['u', 'oo', 'ue'],
    color: '#8b5cf6',
    emoji: '🍇',
  },
  all: {
    id: 'all',
    label: 'all hides inside',
    heart: 'all',
    rule: 'Find the word "all" hiding inside! a says /aw/, and l is doubled: a, l, l.',
    chunkDistractors: ['ol', 'al', 'or'],
    color: '#f59e0b',
    emoji: '⚽',
  },
  ild: {
    id: 'ild',
    label: 'i says its name',
    heart: 'i',
    rule: 'Before l d or n d, one letter i says its name, /eye/. Just one i!',
    chunkDistractors: ['y', 'iy', 'igh'],
    color: '#10b981',
    emoji: '🦁',
  },
  ea: {
    id: 'ea',
    label: 'ea says /e/',
    heart: 'ea',
    rule: 'e and a can team up to say short /e/, like in head and bread.',
    chunkDistractors: ['e', 'ee', 'ai'],
    color: '#ef4444',
    emoji: '🍞',
  },
  oi: {
    id: 'oi',
    label: 'oi in the middle',
    heart: 'oi',
    rule: 'o and i hold hands to say /oi/ in the middle of a word.',
    chunkDistractors: ['o', 'oy', 'oo'],
    color: '#0ea5e9',
    emoji: '🪙',
  },
  custom: {
    id: 'custom',
    label: 'My words',
    heart: '',
    rule: 'Listen for every sound. Some sounds need two letters!',
    chunkDistractors: [],
    color: '#64748b',
    emoji: '⭐',
  },
};

export const PATTERN_ORDER: PatternId[] = ['oi', 'ea', 'all', 'ew', 'ild'];
