import { useEffect, useImperativeHandle, useState } from 'react';
import { BLOCK_BY_CH } from '../data/blocks';
import { wordPicture } from '../data/models/picture';
import { wordFor } from '../data/town';
import { blockAt, HEIGHT, LIFTED_LEVELS, standAt } from '../engine/blocks';
import { landBounds } from '../engine/townState';
import { blockIcon } from '../three/blockArt';
import { critterPicture } from '../three/critterArt';
import type { TownViewProps } from './townView';

/** The town without WebGL: a flat grid seen from above, with the same rules. */
export function TownFlat(props: TownViewProps) {
  const { ref, land, size, items, grid, lifted, learned, hidden, shiny, placing, building, ghost, selected, bridge, critters, asking, tracks, asleep } = props;
  const [jumping, setJumping] = useState<string[]>([]);

  useEffect(() => {
    if (jumping.length === 0) return;
    const t = window.setTimeout(() => setJumping([]), 1600);
    return () => window.clearTimeout(t);
  }, [jumping]);

  useImperativeHandle(
    ref,
    () => ({
      trick: (uid) => setJumping([uid]),
      surprise: (_secret, a, b) => setJumping([a, b]),
      golden: (uid) => setJumping([uid]),
      dance: (id) => setJumping([`critter:${id}`]),
      turn: () => undefined,
      nudge: () => undefined,
      look: () => undefined,
      middle: () => ({ x: 6, z: 6 }),
    }),
    [],
  );

  // Critters stand at home, or beside it when something is in the way.
  const spots = new Map<string, string>();
  for (const c of critters) {
    const [lo, hi] = landBounds(size);
    let best: { key: string; far: number } | null = null;
    for (let x = lo; x <= hi; x++) {
      for (let z = lo; z <= hi; z++) {
        const far = Math.abs(x - c.x) + Math.abs(z - c.z);
        const key = `${x},${z}`;
        if ((best && far >= best.far) || spots.has(key) || blockAt(grid, x, 0, z) || items.some((i) => i.x === x && i.z === z)) continue;
        best = { key, far };
      }
    }
    if (best) spots.set(best.key, c.id);
  }

  const levels = lifted ? LIFTED_LEVELS : HEIGHT;
  const [min] = landBounds(size);
  const cells = Array.from({ length: size * size }, (_, n) => {
    const x = min + (n % size);
    const z = min + Math.floor(n / size);
    let top = levels;
    while (top > 0 && !blockAt(grid, x, top - 1, z)) top--;
    const ch = top > 0 ? blockAt(grid, x, top - 1, z) : '';
    const taken = items.find((i) => i.x === x && i.z === z && i.uid !== placing?.uid);
    const item = taken && taken.y >= top && taken.y < levels ? taken : undefined;
    const critter = !item && top === 0 ? spots.get(`${x},${z}`) : undefined;
    const prints = tracks?.x === x && tracks.z === z && !placing && !building;
    const free = placing && !taken && standAt(grid, x, z, lifted) !== null;
    const todo = building && ghost.some((c) => c.x === x && c.z === z);
    const cls = [
      'wt-cell',
      (x + z) % 2 ? 'odd' : '',
      land > 0 ? 'sand' : '',
      free ? 'free' : '',
      todo ? 'todo' : '',
      item && learned.has(item.id) ? 'learned' : '',
      item && selected === item.uid ? 'selected' : '',
    ];
    const tap = () => {
      if (building) {
        if (todo) props.onBuild({ on: 'ghost', x, z });
        else if (item) props.onBuild({ on: 'thing', uid: item.uid });
        else if (top > 0) props.onBuild({ on: 'block', block: { x, y: top - 1, z }, next: { x, y: top, z } });
        else props.onBuild({ on: 'ground', next: { x, y: 0, z } });
      } else if (placing) {
        if (free) props.onCell(x, z);
      } else if (item) props.onThing(item.uid);
      else if (critter) props.onCritter(critter);
      else if (prints) props.onTracks();
      else props.onGround();
    };
    const label = item ? wordFor(item.id) : critter ? 'A friend' : prints ? 'Footprints' : ch ? `${BLOCK_BY_CH[ch].name}, ${top} high` : 'Empty spot';
    return (
      <button
        key={`${x},${z}`}
        className={cls.filter(Boolean).join(' ')}
        aria-label={label}
        data-cell={`${x},${z}`}
        style={ch && !free ? { backgroundImage: `url(${blockIcon(ch)})` } : undefined}
        onClick={tap}
      >
        {item && <img className={jumping.includes(item.uid) ? 'wt-cell-critter jump' : 'wt-cell-critter'} src={wordPicture(item.id, hidden.has(item.id))} alt="" />}
        {item && shiny.has(item.uid) && <i className="wt-cell-shine">✨</i>}
        {critter && <img className={jumping.includes(`critter:${critter}`) ? 'wt-cell-critter jump' : 'wt-cell-critter'} src={critterPicture(critter)} alt="" />}
        {critter && (asleep || asking.has(critter)) && <i className="wt-cell-shine">{asleep ? '💤' : '💬'}</i>}
        {prints && !item && !critter && <span>👣</span>}
        {!item && top > 1 && <i className="wt-cell-height">{top}</i>}
      </button>
    );
  });
  return (
    <div className="wt-flat">
      {placing && (
        <div className="wt-flat-hover anim-bounce" aria-hidden>
          <img src={wordPicture(placing.id, hidden.has(placing.id))} alt="" />
        </div>
      )}
      <div className="wt-grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
        {cells}
      </div>
      <div className="wt-flat-row">
        <button className="wt-flat-friend" onClick={props.onFriend} aria-label="Say hello">
          🐶
        </button>
        {bridge && (
          <button className="wt-flat-friend" onClick={props.onBridge} aria-label="Go to the other land">
            🌉
          </button>
        )}
      </div>
    </div>
  );
}
