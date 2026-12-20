import type { ReactNode } from 'react';
import type { Grapheme, WordEntry } from '../types';

interface Props {
  entry: WordEntry;
  /** 'letters' = plain word with heart graphemes in gold; 'sounds' = one box per sound */
  mode?: 'letters' | 'sounds';
  size?: 'md' | 'lg' | 'xl';
}

function G({ g }: { g: Grapheme }) {
  return (
    <span className={g.heart ? 'grapheme heart' : 'grapheme'}>
      {g.heart && g.soundKey !== 'silent' && (
        <span className="heart-mark" aria-hidden>
          ♥
        </span>
      )}
      {g.g}
    </span>
  );
}

/**
 * Shows a CORRECTLY spelled word, PLM style: heart parts (tricky letters) in gold, underlined, with a ♥,
 * and a Magic-E arch joining the vowel to its silent e (o⌒e in "trombone").
 */
export function HeartWord({ entry, mode = 'letters', size = 'lg' }: Props) {
  const arch = entry.splitArch;
  const parts: ReactNode[] = [];
  for (let i = 0; i < entry.graphemes.length; i++) {
    if (arch && i === arch[0]) {
      parts.push(
        <span key={i} className="arch">
          {entry.graphemes.slice(arch[0], arch[1] + 1).map((g, k) => (
            <G key={k} g={g} />
          ))}
        </span>,
      );
      i = arch[1];
      continue;
    }
    parts.push(<G key={i} g={entry.graphemes[i]} />);
  }
  return (
    <span className={`heart-word ${mode} size-${size}`} aria-label={entry.word}>
      {parts}
    </span>
  );
}
