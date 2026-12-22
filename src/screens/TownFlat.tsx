import { useEffect, useImperativeHandle, useState } from 'react';
import { lookFor, wordFor } from '../data/town';
import { landBounds } from '../engine/townState';
import type { TownViewProps } from './townView';

/** The town without WebGL: a flat grid of picture tiles with the same rules. */
export function TownFlat({ ref, size, items, learned, placing, selected, onCell, onThing, onFriend }: TownViewProps) {
  const [jumping, setJumping] = useState<string[]>([]);

  useEffect(() => {
    if (jumping.length === 0) return;
    const t = window.setTimeout(() => setJumping([]), 1600);
    return () => window.clearTimeout(t);
  }, [jumping]);

  useImperativeHandle(
    ref,
    () => ({ trick: (uid) => setJumping([uid]), surprise: (_secret, a, b) => setJumping([a, b]), turn: () => undefined }),
    [],
  );

  const [min] = landBounds(size);
  const cells = Array.from({ length: size * size }, (_, n) => {
    const x = min + (n % size);
    const z = min + Math.floor(n / size);
    const item = items.find((i) => i.x === x && i.z === z && i.uid !== placing?.uid);
    const cls = [
      'wt-cell',
      (x + z) % 2 ? 'odd' : '',
      placing && !item ? 'free' : '',
      item && learned.has(item.id) ? 'learned' : '',
      item && selected === item.uid ? 'selected' : '',
    ];
    return (
      <button
        key={`${x},${z}`}
        className={cls.filter(Boolean).join(' ')}
        aria-label={item ? wordFor(item.id) : 'Empty spot'}
        data-cell={`${x},${z}`}
        onClick={() => (placing ? !item && onCell(x, z) : item && onThing(item.uid))}
      >
        {item && <span className={jumping.includes(item.uid) ? 'wt-cell-thing jump' : 'wt-cell-thing'}>{lookFor(item.id).emoji}</span>}
      </button>
    );
  });
  return (
    <div className="wt-flat">
      {placing && (
        <div className="wt-flat-hover anim-bounce" aria-hidden>
          {lookFor(placing.id).emoji}
        </div>
      )}
      <div className="wt-grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
        {cells}
      </div>
      <button className="wt-flat-friend" onClick={onFriend} aria-label="Say hello">
        🐶
      </button>
    </div>
  );
}
