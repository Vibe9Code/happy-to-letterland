import { useEffect, useState } from 'react';
import { familyOf, STARTER_WORDS } from '../data/words';
import type { WeeklyList, WordEntry } from '../types';
import { resolveWord } from './chunker';
import { useProgress } from './progress';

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
  /** More words from the same spelling families (empty when the grown-ups chose "Homework only") */
  extras: WordEntry[];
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
  return {
    list,
    entries,
    extras: settings.familyWords ? familyWords(entries) : [],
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
