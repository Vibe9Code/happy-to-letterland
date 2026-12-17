import { useEffect } from 'react';
import { sfx } from '../engine/audio';
import { useProgress } from '../engine/progress';

const ABC = ['abcdefg', 'hijklmn', 'opqrstu', 'vwxyz'];
const QWERTY = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

interface Props {
  onLetter: (letter: string) => void;
  onBackspace: () => void;
  /** Shows a ✔ Done key when provided */
  onEnter?: () => void;
  disabled?: boolean;
}

/**
 * Child-safe on-screen a–z keyboard (single-story a/g via the Andika font).
 * Never use a native <input> in child gameplay — iPad's predictive bar shows the answer.
 * Also listens to a physical keyboard.
 */
export function LetterPad({ onLetter, onBackspace, onEnter, disabled }: Props) {
  const { settings } = useProgress();
  const rows = settings.keyboard === 'qwerty' ? QWERTY : ABC;

  useEffect(() => {
    if (disabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[a-z]$/i.test(e.key)) {
        e.preventDefault();
        sfx('tap');
        onLetter(e.key.toLowerCase());
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        onBackspace();
      } else if (e.key === 'Enter' && onEnter) {
        e.preventDefault();
        onEnter();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onLetter, onBackspace, onEnter, disabled]);

  return (
    <div className={`letter-pad ${settings.keyboard}`} aria-disabled={disabled}>
      {rows.map((row) => (
        <div className="pad-row" key={row}>
          {row.split('').map((ch) => (
            <button
              key={ch}
              className="pad-key"
              disabled={disabled}
              onClick={() => {
                sfx('tap');
                onLetter(ch);
              }}
            >
              {ch}
            </button>
          ))}
        </div>
      ))}
      <div className="pad-row">
        <button className="pad-key wide back" disabled={disabled} onClick={onBackspace} aria-label="Delete">
          ⌫
        </button>
        {onEnter && (
          <button className="pad-key wide enter" disabled={disabled} onClick={onEnter} aria-label="Done">
            ✔
          </button>
        )}
      </div>
    </div>
  );
}
