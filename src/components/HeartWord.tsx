import type { WordEntry } from '../types';

interface Props {
  entry: WordEntry;
  /** 'letters' = plain word with heart graphemes in gold; 'sounds' = one box per sound */
  mode?: 'letters' | 'sounds';
  size?: 'md' | 'lg' | 'xl';
}

/** Shows a CORRECTLY spelled word with its heart part (tricky letters) in gold with a ♥. */
export function HeartWord({ entry, mode = 'letters', size = 'lg' }: Props) {
  return (
    <span className={`heart-word ${mode} size-${size}`} aria-label={entry.word}>
      {entry.graphemes.map((g, i) => (
        <span key={i} className={g.heart ? 'grapheme heart' : 'grapheme'}>
          {g.heart && <span className="heart-mark" aria-hidden>♥</span>}
          {g.g}
        </span>
      ))}
    </span>
  );
}
