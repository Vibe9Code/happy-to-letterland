export type PatternId = 'ew' | 'all' | 'ild' | 'ea' | 'oi' | 'custom';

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
  /** Teaching chunks for Missing Letters / Word Builder, e.g. ["f", "all"]. Joined must equal `word`. */
  teachChunks: string[];
  /** Index into teachChunks of the tricky chunk to hide in Missing Letters */
  heartChunk: number;
  pattern: PatternId;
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
  /** Wrong-but-plausible chunk choices for Missing Letters (never shown inside a full word) */
  chunkDistractors: string[];
  color: string;
  emoji: string;
}

export interface GameResult {
  /** Rounds answered right first time */
  correct: number;
  /** Rounds played */
  total: number;
  /** Extra stars (not used by the current games). Total stars are still capped at 3. */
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
