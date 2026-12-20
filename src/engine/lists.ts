import { useEffect, useState } from 'react';
import { familyOf, STARTER_WORDS, WORD_BANK, WORDS_BY_ID } from '../data/words';
import type { Level, WeeklyList, WordEntry } from '../types';
import { resolveWord } from './chunker';
import { masteredCount, mistakeMagnetIds, useProgress, type Tier } from './progress';

const FALLBACK: WeeklyList = { title: 'Starter words', words: STARTER_WORDS };

let cached: WeeklyList | null = null;

async function fetchCurrentList(): Promise<WeeklyList> {
  if (cached) return cached;
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}lists/current.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as WeeklyList;
    if (!Array.isArray(data.words) || data.words.length === 0) throw new Error('empty');
    cached = { ...data, words: data.words.map((w) => w.trim().toLowerCase()).filter(Boolean) };
  } catch {
    cached = FALLBACK;
  }
  return cached;
}

export interface ActiveList {
  list: WeeklyList;
  entries: WordEntry[];
  /** More bank words to mix in: same families + the chosen level + past mistakes (empty when "Homework list only") */
  extras: WordEntry[];
  /** Bank levels in play right now (from the grown-ups' tier setting) */
  levels: Level[];
  /** true when the parent overrode the published list on this device */
  isOverride: boolean;
  loading: boolean;
}

/** The week's word list: parent's on-device override, else public/lists/current.json, else the starter words. */
export function useActiveList(): ActiveList {
  const { listOverride, settings } = useProgress();
  const [published, setPublished] = useState<WeeklyList | null>(cached);
  useEffect(() => {
    if (!published) void fetchCurrentList().then(setPublished);
  }, [published]);
  const list = listOverride ?? published ?? FALLBACK;
  const entries = list.words.map(resolveWord);
  const levels = levelsFor(settings.tier);
  return {
    list,
    entries,
    levels,
    extras: settings.familyWords ? extraWords(entries, levels, settings.tier === 'auto' || settings.tier === 3) : [],
    isOverride: !!listOverride,
    loading: !listOverride && !published,
  };
}

/** Whole days from today until the dictation date (0 = today, negative = past). */
export function daysUntil(dateStr?: string): number | null {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  const target = new Date(y, m - 1, d).getTime();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today.getTime()) / 86_400_000);
}

/** Family words for a homework list: same pattern, not already on the list, no repeats. */
export function familyWords(entries: WordEntry[]): WordEntry[] {
  const have = new Set(entries.map((e) => e.id));
  const out: WordEntry[] = [];
  for (const e of entries) {
    for (const f of familyOf(e)) {
      if (!have.has(f.id)) {
        have.add(f.id);
        out.push(f);
      }
    }
  }
  return out;
}

/** Auto-Mix grows with her: Level 1 first, Level 2 after 10 mastered words, the Boss Mix after 30. */
export function levelsFor(tier: Tier): Level[] {
  if (tier !== 'auto') return [tier];
  const m = masteredCount();
  return m >= 30 ? [1, 2, 3] : m >= 10 ? [1, 2] : [1];
}

/**
 * Words mixed in beside the homework: same-family words at the chosen levels, the rest of those levels,
 * and (Auto-Mix / Level 3) any word she has got wrong and not mastered yet.
 */
export function extraWords(entries: WordEntry[], levels: Level[], withMistakes: boolean): WordEntry[] {
  const have = new Set(entries.map((e) => e.id));
  const out: WordEntry[] = [];
  const add = (w: WordEntry | undefined) => {
    if (w && !have.has(w.id)) {
      have.add(w.id);
      out.push(w);
    }
  };
  if (withMistakes) mistakeMagnetIds().forEach((id) => add(WORDS_BY_ID[id]));
  familyWords(entries).filter((w) => levels.includes(w.level)).forEach(add);
  WORD_BANK.filter((w) => levels.includes(w.level)).forEach(add);
  return out;
}
