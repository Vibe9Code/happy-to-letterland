import type { Grapheme, PatternId, WordEntry } from '../types';

/** Default sound key for single letters / common groups (display label is `/key/`). */
const DEFAULT_SOUND: Record<string, string> = {
  c: 'k', ck: 'k', ch: 'ch', sh: 'sh', th: 'th', ll: 'l', ss: 's', ff: 'f',
};

/**
 * Spec mini-language: space-separated graphemes. `*` marks a heart grapheme,
 * `=key` overrides the sound key. e.g. "f a*=aw ll*=l".
 */
function parseGraphemes(spec: string): Grapheme[] {
  return spec.split(' ').map((tok) => {
    const [lettersRaw, key] = tok.split('=');
    const heart = lettersRaw.endsWith('*');
    const g = heart ? lettersRaw.slice(0, -1) : lettersRaw;
    const soundKey = key ?? DEFAULT_SOUND[g] ?? g;
    return { g, sound: `/${soundKey}/`, soundKey, ...(heart ? { heart: true } : {}) };
  });
}

interface Def {
  spec: string;
  chunks: string[];
  heartChunk: number;
  emoji: string;
  sentence: string;
  realWordDistractors?: string[];
  coaching?: Record<string, string>;
}

function make(pattern: PatternId, defs: Record<string, Def>): WordEntry[] {
  return Object.entries(defs).map(([word, d]) => {
    const graphemes = parseGraphemes(d.spec);
    if (graphemes.map((x) => x.g).join('') !== word) throw new Error(`grapheme spec mismatch: ${word}`);
    if (d.chunks.join('') !== word) throw new Error(`chunk mismatch: ${word}`);
    return {
      id: word,
      word,
      graphemes,
      teachChunks: d.chunks,
      heartChunk: d.heartChunk,
      pattern,
      emoji: d.emoji,
      sentence: d.sentence,
      realWordDistractors: d.realWordDistractors,
      coaching: d.coaching,
    };
  });
}

const EW = make('ew', {
  new: {
    spec: 'n ew*=yoo', chunks: ['n', 'ew'], heartChunk: 1, emoji: '✨', sentence: 'I have a new pencil.',
    realWordDistractors: ['now', 'net', 'nut'],
    coaching: {
      nu: 'The /yoo/ at the end of new is spelled e, w. n, e, w.',
      noo: 'At the end of a word, /oo/ is often spelled e, w. n, e, w.',
      nue: 'Good try! In new we use e, w. n, e, w.',
    },
  },
  few: { spec: 'f ew*=yoo', chunks: ['f', 'ew'], heartChunk: 1, emoji: '🍇', sentence: 'I ate a few grapes.' },
  flew: { spec: 'f l ew*=oo', chunks: ['fl', 'ew'], heartChunk: 1, emoji: '🐦', sentence: 'The bird flew up high.' },
  grew: { spec: 'g r ew*=oo', chunks: ['gr', 'ew'], heartChunk: 1, emoji: '🌱', sentence: 'The plant grew tall.' },
  chew: { spec: 'ch ew*=oo', chunks: ['ch', 'ew'], heartChunk: 1, emoji: '😋', sentence: 'Chew your food slowly.' },
  blew: { spec: 'b l ew*=oo', chunks: ['bl', 'ew'], heartChunk: 1, emoji: '💨', sentence: 'The wind blew my hat away.' },
  drew: { spec: 'd r ew*=oo', chunks: ['dr', 'ew'], heartChunk: 1, emoji: '🖍️', sentence: 'She drew a big red heart.' },
  stew: { spec: 's t ew*=oo', chunks: ['st', 'ew'], heartChunk: 1, emoji: '🥘', sentence: 'Mum made a hot stew.' },
  crew: { spec: 'c r ew*=oo', chunks: ['cr', 'ew'], heartChunk: 1, emoji: '🚢', sentence: 'The ship has a happy crew.' },
  threw: { spec: 'th r ew*=oo', chunks: ['thr', 'ew'], heartChunk: 1, emoji: '⚾', sentence: 'He threw the ball to me.' },
  screw: { spec: 's c r ew*=oo', chunks: ['scr', 'ew'], heartChunk: 1, emoji: '🔩', sentence: 'Dad turned the screw.' },
  dew: { spec: 'd ew*=yoo', chunks: ['d', 'ew'], heartChunk: 1, emoji: '💧', sentence: 'There is dew on the grass.' },
});

const ALL = make('all', {
  fall: {
    spec: 'f a*=aw ll*=l', chunks: ['f', 'all'], heartChunk: 1, emoji: '🍂', sentence: 'Watch the leaves fall.',
    realWordDistractors: ['fill', 'full', 'fell'],
    coaching: {
      fol: 'You heard the l, great! Now find the word "all" inside: f + all = fall.',
      fal: 'So close! all has two l letters: f, a, l, l.',
      foll: 'So close! The /aw/ is spelled with a: f, a, l, l.',
      for: 'f, o, r spells "for". For fall, find "all" inside: f, a, l, l.',
    },
  },
  ball: { spec: 'b a*=aw ll*=l', chunks: ['b', 'all'], heartChunk: 1, emoji: '⚽', sentence: 'Kick the red ball.' },
  call: { spec: 'c a*=aw ll*=l', chunks: ['c', 'all'], heartChunk: 1, emoji: '📞', sentence: 'I will call my friend.' },
  tall: { spec: 't a*=aw ll*=l', chunks: ['t', 'all'], heartChunk: 1, emoji: '🦒', sentence: 'The giraffe is very tall.' },
  wall: { spec: 'w a*=aw ll*=l', chunks: ['w', 'all'], heartChunk: 1, emoji: '🧱', sentence: 'The cat sat on the wall.' },
  small: { spec: 's m a*=aw ll*=l', chunks: ['sm', 'all'], heartChunk: 1, emoji: '🐭', sentence: 'The mouse is very small.' },
  hall: { spec: 'h a*=aw ll*=l', chunks: ['h', 'all'], heartChunk: 1, emoji: '🚪', sentence: 'Hang your coat in the hall.' },
  mall: { spec: 'm a*=aw ll*=l', chunks: ['m', 'all'], heartChunk: 1, emoji: '🛍️', sentence: 'We went to the shopping mall.' },
  stall: { spec: 's t a*=aw ll*=l', chunks: ['st', 'all'], heartChunk: 1, emoji: '🍎', sentence: 'We bought apples at the stall.' },
  football: {
    spec: 'f oo=u t b a*=aw ll*=l', chunks: ['foot', 'b', 'all'], heartChunk: 2, emoji: '🏈', sentence: 'We play football after school.',
  },
});

const ILD = make('ild', {
  child: {
    spec: 'ch i*=eye l d', chunks: ['ch', 'i', 'ld'], heartChunk: 1, emoji: '🧒', sentence: 'Every child likes to play.',
    realWordDistractors: ['chill', 'chin', 'mild'],
    coaching: {
      chiyld: 'Just one i says /eye/ in child. No y needed: c, h, i, l, d.',
      chiald: 'Just one i says /eye/ in child: c, h, i, l, d.',
      chield: 'Just one i says /eye/ in child: c, h, i, l, d.',
      chighld: 'Before l d, one i is enough: c, h, i, l, d.',
      chyld: 'Use i, not y, in the middle: c, h, i, l, d.',
    },
  },
  wild: { spec: 'w i*=eye l d', chunks: ['w', 'i', 'ld'], heartChunk: 1, emoji: '🦁', sentence: 'A lion is a wild animal.' },
  mild: { spec: 'm i*=eye l d', chunks: ['m', 'i', 'ld'], heartChunk: 1, emoji: '🍲', sentence: 'The soup is mild, not spicy.' },
  kind: { spec: 'k i*=eye n d', chunks: ['k', 'i', 'nd'], heartChunk: 1, emoji: '💗', sentence: 'Be kind to your friends.' },
  find: { spec: 'f i*=eye n d', chunks: ['f', 'i', 'nd'], heartChunk: 1, emoji: '🔍', sentence: 'Can you find my shoe?' },
  mind: { spec: 'm i*=eye n d', chunks: ['m', 'i', 'nd'], heartChunk: 1, emoji: '🧠', sentence: 'Use your mind to think.' },
  blind: { spec: 'b l i*=eye n d', chunks: ['bl', 'i', 'nd'], heartChunk: 1, emoji: '🪟', sentence: 'Pull down the blind.' },
  grind: { spec: 'g r i*=eye n d', chunks: ['gr', 'i', 'nd'], heartChunk: 1, emoji: '☕', sentence: 'Grind the coffee beans.' },
  behind: { spec: 'b e=ee h i*=eye n d', chunks: ['beh', 'i', 'nd'], heartChunk: 1, emoji: '🌳', sentence: 'Hide behind the tree.' },
});

const EA = make('ea', {
  head: {
    spec: 'h ea*=e d', chunks: ['h', 'ea', 'd'], heartChunk: 1, emoji: '🙆', sentence: 'Put your hat on your head.',
    realWordDistractors: ['had', 'hid', 'heed'],
    coaching: {
      hed: 'The /e/ in head is spelled e, a. h, e, a, d.',
      hedd: 'The /e/ in head is spelled e, a. h, e, a, d.',
      heed: 'Good listening! In head, the /e/ is e, a: h, e, a, d.',
    },
  },
  bread: { spec: 'b r ea*=e d', chunks: ['br', 'ea', 'd'], heartChunk: 1, emoji: '🍞', sentence: 'I like bread with jam.' },
  ready: { spec: 'r ea*=e d y=ee', chunks: ['r', 'ea', 'dy'], heartChunk: 1, emoji: '🏁', sentence: 'Are you ready to go?' },
  heavy: { spec: 'h ea*=e v y=ee', chunks: ['h', 'ea', 'vy'], heartChunk: 1, emoji: '🏋️', sentence: 'This bag is very heavy.' },
  spread: { spec: 's p r ea*=e d', chunks: ['spr', 'ea', 'd'], heartChunk: 1, emoji: '🧈', sentence: 'Spread the butter on the toast.' },
  thread: { spec: 'th r ea*=e d', chunks: ['thr', 'ea', 'd'], heartChunk: 1, emoji: '🧵', sentence: 'Put the thread in the needle.' },
  feather: { spec: 'f ea*=e th er', chunks: ['f', 'ea', 'ther'], heartChunk: 1, emoji: '🪶', sentence: 'The bird lost a feather.' },
  weather: { spec: 'w ea*=e th er', chunks: ['w', 'ea', 'ther'], heartChunk: 1, emoji: '🌦️', sentence: 'The weather is sunny today.' },
  breath: { spec: 'b r ea*=e th', chunks: ['br', 'ea', 'th'], heartChunk: 1, emoji: '🌬️', sentence: 'Take a big deep breath.' },
  sweater: { spec: 's w ea*=e t er', chunks: ['sw', 'ea', 'ter'], heartChunk: 1, emoji: '🧶', sentence: 'Put on your warm sweater.' },
  instead: { spec: 'i n s t ea*=e d', chunks: ['inst', 'ea', 'd'], heartChunk: 1, emoji: '🥛', sentence: 'Have milk instead of juice.' },
});

const OI = make('oi', {
  coin: {
    spec: 'c oi* n', chunks: ['c', 'oi', 'n'], heartChunk: 1, emoji: '🪙', sentence: 'I found a shiny coin.',
    realWordDistractors: ['corn', 'cone', 'can'],
    coaching: {
      con: 'The /oi/ needs two letters, o and i: c, o, i, n.',
      coyn: 'o y likes the END of a word. In the middle we use o, i: c, o, i, n.',
      coon: 'Listen: /oi/. That is o and i holding hands: c, o, i, n.',
      kon: 'Coin starts with c, and /oi/ is o, i: c, o, i, n.',
      koin: 'Coin starts with c: c, o, i, n.',
    },
  },
  oil: { spec: 'oi* l', chunks: ['oi', 'l'], heartChunk: 0, emoji: '🫒', sentence: 'We cook with oil.' },
  boil: { spec: 'b oi* l', chunks: ['b', 'oi', 'l'], heartChunk: 1, emoji: '♨️', sentence: 'Boil the water for tea.' },
  soil: { spec: 's oi* l', chunks: ['s', 'oi', 'l'], heartChunk: 1, emoji: '🪴', sentence: 'Plant the seed in the soil.' },
  join: { spec: 'j oi* n', chunks: ['j', 'oi', 'n'], heartChunk: 1, emoji: '🤝', sentence: 'Come and join the game.' },
  point: { spec: 'p oi* n t', chunks: ['p', 'oi', 'nt'], heartChunk: 1, emoji: '👉', sentence: 'Point to the moon.' },
  foil: { spec: 'f oi* l', chunks: ['f', 'oi', 'l'], heartChunk: 1, emoji: '🌯', sentence: 'Wrap the sandwich in foil.' },
  coil: { spec: 'c oi* l', chunks: ['c', 'oi', 'l'], heartChunk: 1, emoji: '🐍', sentence: 'The snake is in a coil.' },
  spoil: { spec: 's p oi* l', chunks: ['sp', 'oi', 'l'], heartChunk: 1, emoji: '🎁', sentence: "Don't spoil the surprise!" },
  noise: { spec: 'n oi* se=z', chunks: ['n', 'oi', 'se'], heartChunk: 1, emoji: '📢', sentence: 'What a loud noise!' },
  toilet: { spec: 't oi* l e=i t', chunks: ['t', 'oi', 'let'], heartChunk: 1, emoji: '🚽', sentence: 'Wash your hands after the toilet.' },
});

export const WORD_BANK: WordEntry[] = [...OI, ...EA, ...ALL, ...EW, ...ILD];

export const WORDS_BY_ID: Record<string, WordEntry> = Object.fromEntries(WORD_BANK.map((w) => [w.id, w]));

/** Other bank words with the same spelling pattern ("more words like this"). */
export function familyOf(entry: WordEntry): WordEntry[] {
  if (entry.pattern === 'custom') return [];
  return WORD_BANK.filter((w) => w.pattern === entry.pattern && w.id !== entry.id);
}

/** The 5 words from the class dictation that started this project. */
export const STARTER_WORDS = ['new', 'fall', 'child', 'head', 'coin'];
