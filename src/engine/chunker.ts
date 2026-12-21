import { PATTERNS } from '../data/patterns';
import { WORDS_BY_ID } from '../data/words';
import type { Grapheme, WordEntry } from '../types';

/** Multi-letter groups, longest first. Vowel teams are marked as heart parts. */
const GROUPS: { g: string; heart: boolean }[] = [
  ...['tch', 'igh', 'all', 'air', 'ear', 'eer', 'ure'].map((g) => ({ g, heart: g !== 'tch' })),
  ...['ch', 'sh', 'th', 'wh', 'ph', 'ck', 'ng', 'nk', 'll', 'ss', 'ff', 'zz', 'qu'].map((g) => ({ g, heart: false })),
  ...['ee', 'ea', 'ai', 'ay', 'oa', 'ow', 'ou', 'oi', 'oy', 'oo', 'ew', 'ue', 'ui', 'ie', 'ar', 'or', 'er', 'ir', 'ur', 'aw', 'au'].map(
    (g) => ({ g, heart: true }),
  ),
];

/** Greedy longest-match split of an unknown word into graphemes. */
export function autoGraphemes(word: string): Grapheme[] {
  const out: Grapheme[] = [];
  let i = 0;
  while (i < word.length) {
    const hit = GROUPS.find((x) => word.startsWith(x.g, i));
    const g = hit ? hit.g : word[i];
    out.push({ g, sound: `/${g}/`, soundKey: g, ...(hit?.heart ? { heart: true } : {}) });
    i += g.length;
  }
  // Magic-e: a final "e" after consonant+vowel is silent and tricky.
  const last = out[out.length - 1];
  if (word.length > 3 && last?.g === 'e') last.heart = true;
  return out;
}

/** Build a WordEntry for a word that is not in the bank (parent's custom weekly words). */
export function autoWordEntry(raw: string): WordEntry {
  const word = raw.trim().toLowerCase();
  const graphemes = autoGraphemes(word);
  let heartIdx = graphemes.findIndex((g) => g.heart);
  if (heartIdx < 0) heartIdx = graphemes.findIndex((g) => /[aeiouy]/.test(g.g));
  if (heartIdx < 0) heartIdx = 0;
  const before = graphemes.slice(0, heartIdx).map((g) => g.g).join('');
  const heart = graphemes[heartIdx]?.g ?? word;
  const after = graphemes.slice(heartIdx + 1).map((g) => g.g).join('');
  const teachChunks = [before, heart, after].filter((c) => c.length > 0);
  const heartChunk = before ? 1 : 0;
  return {
    id: word,
    word,
    graphemes,
    teachChunks,
    heartChunk,
    heartChunks: [heartChunk],
    pattern: 'custom',
    level: word.length > 6 ? 2 : 1,
    emoji: '⭐',
    sentence: word,
  };
}

/** Look up a word in the bank, or auto-build it. */
export function resolveWord(idOrWord: string): WordEntry {
  return WORDS_BY_ID[idOrWord.toLowerCase()] ?? autoWordEntry(idOrWord);
}

/* ------------------------------------------------------------------ heart-chunk alternatives */

/**
 * Plausible wrong spellings of one heart chunk (the PhonicsPlus "which spelling?" choices).
 * Looked up as `chunk:soundKey`, then `pattern:chunk`, then `chunk`, then the pattern's list.
 */
const ALTS: Record<string, string[]> = {
  // v5 everyday writing words (her real mix-ups first: sdool, grss, blcck, poy…)
  wh: ['w', 'h', 'wu'],
  'ch:k': ['d', 'c', 'k'],
  ss: ['s', 'z', 'sh'],
  ck: ['cc', 'k', 'c'],
  str: ['st', 'sr', 'sdr'],
  ff: ['f', 'ph', 'gh'],
  'ph:f': ['f', 'ff', 'p'],
  'ere:air': ['air', 'are', 'ear'],
  'ere:er': ['er', 'ur', 'ir'],
  'eir:air': ['ere', 'air', 'ier'],
  'ey:ay': ['ay', 'ai', 'a'],
  'o:oo': ['oo', 'u', 'ew'],
  'o:u': ['u', 'a', 'oo'],
  'a:e': ['e', 'ai', 'ea'],
  'a:ar': ['ar', 'er', 'or'],
  'e:ee': ['ee', 'ea', 'i'],
  'ie:e': ['e', 'ei', 'ea'],
  'au:o': ['o', 'or', 'aw'],
  'wr:r': ['r', 'rw', 'w'],
  rr: ['r', 'w', 'rw'],
  oi: ['oy', 'o', 'oo'],
  oy: ['oi', 'oe', 'o'],
  ea: ['e', 'ee', 'ai'],
  'ea:ee': ['ee', 'e', 'ie'],
  all: ['oll', 'ol', 'al'],
  al: ['ol', 'or', 'aw'],
  'a:o': ['o', 'u', 'or'],
  'a:aw': ['or', 'o', 'au'],
  'ar:or': ['or', 'aw', 'oor'],
  'or:er': ['er', 'ur', 'ir'],
  ir: ['er', 'ur', 'ear'],
  er: ['ur', 'ir', 'a'],
  ur: ['ir', 'er', 'or'],
  ear: ['er', 'ur', 'ir'],
  ar: ['or', 'er', 'a'],
  or: ['aw', 'ar', 'ur'],
  are: ['air', 'ear', 'ar'],
  igh: ['i', 'ie', 'y'],
  'ie:eye': ['y', 'igh', 'i'],
  ie: ['ee', 'ea', 'ei'],
  ou: ['ow', 'oo', 'o'],
  'ou:oo': ['oo', 'u', 'ew'],
  ow: ['ou', 'o', 'oa'],
  aw: ['or', 'au', 'a'],
  au: ['aw', 'or', 'o'],
  oo: ['u', 'ew', 'ue'],
  'oo:u': ['u', 'ou', 'o'],
  ue: ['oo', 'ew', 'u'],
  ew: ['oo', 'ue', 'u'],
  ui: ['oo', 'ew', 'u'],
  'u:yoo': ['oo', 'ew', 'ue'],
  ueue: ['ue', 'eue', 'u'],
  'o:oh': ['oa', 'ow', 'oe'],
  'i:eye': ['y', 'igh', 'ie'],
  ey: ['y', 'ee', 'ie'],
  'y:ee': ['ey', 'ee', 'ie'],
  'y:eye': ['i', 'igh', 'ie'],
  tion: ['sion', 'shun', 'shon'],
  sion: ['tion', 'shun', 'zhun'],
  ture: ['cher', 'chur', 'tcher'],
  oul: ['oo', 'u', 'ou'],
  'ed:t': ['t', 'd', 'id'],
  'ed:d': ['d', 't', 'id'],
  'ed:id': ['id', 'it', 'ud'],
  ed: ['t', 'd', 'id'],
  ful: ['full', 'fol', 'fal'],
  less: ['les', 'liss', 'lass'],
  ay: ['ai', 'a', 'ey'],
  ai: ['ay', 'a', 'ae'],
  ee: ['ea', 'e', 'ie'],
  'magic:a': ['ai', 'ay', 'e'],
  'magic:i': ['igh', 'ie', 'y'],
  'magic:o': ['oa', 'ow', 'oo'],
  'magic:u': ['oo', 'ew', 'ue'],
};

/** Grapheme index where teach chunk `ci` starts (heart chunks are always one grapheme). */
function graphemeIndexOfChunk(entry: WordEntry, ci: number): number {
  const offset = entry.teachChunks.slice(0, ci).join('').length;
  let pos = 0;
  for (let gi = 0; gi < entry.graphemes.length; gi++) {
    if (pos === offset) return gi;
    pos += entry.graphemes[gi].g.length;
  }
  return -1;
}

function matchCase(alt: string, like: string): string {
  return like[0] && like[0] !== like[0].toLowerCase() ? alt[0].toUpperCase() + alt.slice(1) : alt;
}

/** Wrong-but-plausible spellings for heart chunk `ci` of a word (never equal to the real chunk). */
export function heartAlternatives(entry: WordEntry, ci = entry.heartChunk): string[] {
  const chunk = entry.teachChunks[ci] ?? '';
  const lower = chunk.toLowerCase();
  const gi = graphemeIndexOfChunk(entry, ci);
  const key = gi >= 0 ? entry.graphemes[gi].soundKey : '';
  const isArchVowel = !!entry.splitArch && gi === entry.splitArch[0];
  const list =
    (isArchVowel ? ALTS[`magic:${lower}`] : undefined) ??
    ALTS[`${lower}:${key}`] ??
    ALTS[`${entry.pattern}:${lower}`] ??
    ALTS[lower] ??
    PATTERNS[entry.pattern].chunkDistractors;
  return [...new Set(list.map((a) => matchCase(a, chunk)))].filter((a) => a && a.toLowerCase() !== lower);
}

const VOWEL_SWAPS = ['a', 'e', 'i', 'o', 'u', 'ee', 'oo', 'ai', 'oa', 'y'];

/**
 * Chunk choices for Missing Letters: the correct heart chunk + (count-1) plausible wrong chunks, shuffled.
 * Never produces a full misspelled word — only the chunk.
 */
export function chunkChoices(entry: WordEntry, count = 4): string[] {
  const correct = entry.teachChunks[entry.heartChunk];
  const pool = heartAlternatives(entry);
  if (pool.length < count - 1) {
    if (correct.length >= 2) pool.push(correct[0], correct.slice(0, -1), correct.split('').reverse().join(''));
    pool.push(...VOWEL_SWAPS);
  }
  const wrong = [...new Set(pool.filter((c) => c && c !== correct))].slice(0, count - 1);
  return shuffle([correct, ...wrong]);
}

/**
 * Sound-alike misspellings for Impostor Smash ("berd" for bird, "wollet" for wallet), most useful first:
 * the word's own workbook foils, then each heart chunk swapped for a plausible spelling, then a dropped Magic E.
 * Never returns the real word or another real bank word.
 */
export function foilsFor(entry: WordEntry, n: number): string[] {
  const word = entry.word;
  const out: string[] = [];
  const add = (f: string) => {
    const lower = f.toLowerCase();
    if (lower === word.toLowerCase() || out.some((o) => o.toLowerCase() === lower)) return;
    out.push(f);
  };
  (entry.foils ?? []).forEach(add);
  const swaps: string[][] = entry.heartChunks.map((ci) =>
    heartAlternatives(entry, ci).map((alt) => entry.teachChunks.map((c, i) => (i === ci ? alt : c)).join('')),
  );
  // Interleave: first alternative of every heart chunk, then the second ones…
  for (let k = 0; k < 3; k++) {
    for (const list of swaps) {
      const f = list[k];
      if (f && !WORDS_BY_ID[f.toLowerCase()]) add(f);
    }
  }
  if (entry.splitArch) {
    const eIdx = entry.splitArch[1];
    add(entry.graphemes.filter((_, i) => i !== eIdx).map((g) => g.g).join(''));
  }
  return out.slice(0, n);
}

/* ------------------------------------------------------------------ cubes / blocks */

const VOWEL = /[aeiouy]/i;
const ONSETS = new Set([
  'bl', 'br', 'cl', 'cr', 'dr', 'fl', 'fr', 'gl', 'gr', 'pl', 'pr', 'sc', 'sk', 'sl', 'sm', 'sn', 'sp', 'st', 'sw', 'tr', 'tw',
  'thr', 'spr', 'str', 'scr', 'shr', 'squ', 'ch', 'sh', 'th', 'wh', 'ph', 'qu', 'kn', 'wr',
]);
const UNITS = ['tch', 'ch', 'sh', 'th', 'wh', 'ph', 'ck', 'ng', 'll', 'ss', 'ff', 'zz', 'qu'];

function validOnset(c: string): boolean {
  return c.length <= 1 || ONSETS.has(c.toLowerCase());
}

/** Split a plain chunk at syllable-ish boundaries: "llet" → l + let, "spaper" → s + pa + per, "tprint" → t + print. */
function splitPlain(chunk: string): string[] {
  const lower = chunk.toLowerCase();
  const firstV = lower.search(VOWEL);
  if (firstV < 0) return [chunk];
  if (/^[^aeiouy]+le$/.test(lower)) return [chunk]; // "tle", "ple": one syllable
  // 1) An onset that can't start a syllable ("ll", "kf", "ndn") gives its front letters to the previous syllable.
  const cluster = lower.slice(0, firstV);
  if (cluster.length >= 2 && !validOnset(cluster)) {
    let cut = 1;
    while (cut < cluster.length && !validOnset(cluster.slice(cut))) cut++;
    return [chunk.slice(0, cut), ...splitPlain(chunk.slice(cut))];
  }
  // 2) Between two vowel groups: V|CV, or VC|CV keeping the longest valid onset on the right.
  let i = firstV;
  while (i < lower.length && VOWEL.test(lower[i])) i++;
  const consStart = i;
  while (i < lower.length && !VOWEL.test(lower[i])) i++;
  if (i >= lower.length) return [chunk]; // one vowel group: a single syllable
  const cons = lower.slice(consStart, i);
  // A final "e" (purple → "ple") or "y" after a consonant is not a new syllable worth a cube on its own.
  const rest = lower.slice(i);
  if (rest === 'e') return [chunk];
  let cut = consStart;
  if (cons.length > 1) {
    let k = 1;
    while (k < cons.length && !validOnset(cons.slice(k))) k++;
    cut = consStart + k;
  }
  if (cut <= 0 || cut >= chunk.length) return [chunk];
  return [chunk.slice(0, cut), ...splitPlain(chunk.slice(cut))];
}

/** Letters of a vowel-less cluster as cubes, keeping digraphs together: "thr" → th + r, "ld" → l + d. */
function splitCluster(chunk: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < chunk.length) {
    const unit = UNITS.find((u) => chunk.toLowerCase().startsWith(u, i));
    const len = unit ? unit.length : 1;
    out.push(chunk.slice(i, i + len));
    i += len;
  }
  return out;
}

export interface Piece {
  text: string;
  heart: boolean;
}

/**
 * The blocks / cubes a word is built from. Heart chunks stay whole (that's the lesson);
 * long plain chunks are split at syllables so "handkerchief" is 6 blocks, not 12 tiny tiles on an iPhone.
 * Level 1 words split short consonant blends into letters so there is still something to build.
 */
export function cubePieces(entry: WordEntry): Piece[] {
  // Syllable boundaries (letter offsets) from the data, when given.
  const bounds = new Set<number>();
  if (entry.syllables) {
    let at = 0;
    for (const s of entry.syllables.slice(0, -1)) bounds.add((at += s.length));
  }
  const out: Piece[] = [];
  let offset = 0;
  entry.teachChunks.forEach((chunk, ci) => {
    const start = offset;
    offset += chunk.length;
    if (entry.heartChunks.includes(ci) || (entry.splitArch && graphemeIndexOfChunk(entry, ci) === entry.splitArch[1])) {
      out.push({ text: chunk, heart: true });
      return;
    }
    // Cut at syllable boundaries first, then split each part.
    const parts: string[] = [];
    let last = 0;
    for (let k = 1; k < chunk.length; k++) {
      if (bounds.has(start + k)) {
        parts.push(chunk.slice(last, k));
        last = k;
      }
    }
    parts.push(chunk.slice(last));
    for (const part of parts) {
      const pieces = splitPlain(part);
      for (const p of pieces) {
        if (!VOWEL.test(p) && !(entry.level > 1 && ONSETS.has(p.toLowerCase()))) out.push(...splitCluster(p).map((t) => ({ text: t, heart: false })));
        else out.push({ text: p, heart: false });
      }
    }
  });
  return out;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
