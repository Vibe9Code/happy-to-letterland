/**
 * Spelling pattern families from Phonics Decoded 6 & 7 (PLM methodology).
 * Old ids (ew, all, ild, ea, oi) are kept so saved progress and lists still work.
 */
export type PatternId =
  | 'ed' // -ed endings: jumped, twisted
  | 'wa' // a after w: wash, swan, wallet, was
  | 'all' // all / al / alk: fall, salt, chalk
  | 'old' // -old / -oll / -olt: gold, roll, bolt
  | 'ild' // -ild / -ind: child, blind
  | 'ey' // -ey / -y at the end: donkey, jelly
  | 'tion' // -tion / -sion / -ture: station, vision, picture
  | 'ould' // could, would, should
  | 'er' // ir / er / ur / ear: bird, her, nurse, earth
  | 'ar' // ar / or: barefoot, forward
  | 'war' // war / wor: warm, worm
  | 'oi' // oi / oy: coin, boy
  | 'ea' // short ea: head, bread
  | 'igh' // igh: light, night
  | 'ie' // long-e ie: chief, field
  | 'ou' // ou / ow: cloud, owl
  | 'aw' // aw / au: claw, launch
  | 'ew' // the /oo/ team: oo, ou, ue, ew, ui, u
  | 'magic' // split digraphs a_e, i_e, o_e, u_e
  | 'wh' // question & pointer words: who, why, where, there, they
  | 'sight' // everyday writing words: school, because, friend, grass
  | 'custom';

export type Level = 1 | 2 | 3;

/** One letter group that makes one sound. `heart` marks the tricky part. */
export interface Grapheme {
  /** Letters, e.g. "oi" */
  g: string;
  /** Kid-friendly sound label, e.g. "/oi/" (display only — never sent to TTS) */
  sound: string;
  /** Key for an optional clip at public/audio/sounds/<soundKey>.mp3 */
  soundKey: string;
  heart?: boolean;
}

export interface WordEntry {
  /** Unique id; same as the word unless it is a homograph ("read#2") */
  id: string;
  word: string;
  /** One entry per SOUND. Joined letters must equal `word`. */
  graphemes: Grapheme[];
  /** Teaching chunks for Missing Letters / Word Builder / Cube Word, e.g. ["f", "all"]. Joined must equal `word`. */
  teachChunks: string[];
  /** Main tricky chunk (index into teachChunks) — the first of `heartChunks` */
  heartChunk: number;
  /** Every tricky chunk (2-sound words like notebook, birthday have two) */
  heartChunks: number[];
  /** PLM Magic-E arch: grapheme indices of the vowel and its silent e (o⌒e in "trombone") */
  splitArch?: [number, number];
  /** Spoken/visual syllables for long words: ["break", "fast"] */
  syllables?: string[];
  /** Workbook-style sound-alike misspellings for Impostor Smash ("berd" for bird). Shown briefly, never kept on screen. */
  foils?: string[];
  pattern: PatternId;
  level: Level;
  emoji: string;
  /** Sentence spoken in dictation: "Watch the leaves fall." */
  sentence: string;
  /** Real-word look/sound-alikes (never misspellings) for listening games */
  realWordDistractors?: string[];
  /** Exact wrong spellings she has made → targeted coaching line */
  coaching?: Record<string, string>;
}

export interface Pattern {
  id: PatternId;
  /** Short title, e.g. "oi in the middle" */
  label: string;
  /** The heart letters, e.g. "oi" */
  heart: string;
  /** One-sentence plain rule, spoken & shown */
  rule: string;
  /** Very short hint shown after a wrong try, e.g. "o + i together" */
  hint: string;
  /** Spoken version of the hint (no isolated letter groups like "oi" — TTS reads them badly) */
  hintSay: string;
  /** Wrong-but-plausible chunk choices for Missing Letters / decoy cubes / foils (never shown inside a full word except in Impostor Smash) */
  chunkDistractors: string[];
  color: string;
  emoji: string;
}

export interface GameResult {
  /** Rounds answered right first time */
  correct: number;
  /** Rounds played */
  total: number;
  /** Extra stars (Book Buddy). Total stars are still capped at 3 per game. */
  bonus?: number;
}

/** Every game receives the words to play and reports when done. Games record per-word results themselves via engine/progress. */
export interface GameProps {
  words: WordEntry[];
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

export interface WeeklyList {
  title: string;
  /** YYYY-MM-DD, optional */
  dictationDate?: string;
  /** Word ids from the bank, or any new lowercase word (auto-chunked) */
  words: string[];
}
