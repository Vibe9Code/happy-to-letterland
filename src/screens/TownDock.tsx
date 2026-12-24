import { useEffect, useRef, type CSSProperties } from 'react';
import { BLOCKS } from '../data/blocks';
import { blockIcon } from '../three/blockArt';

/** Everyday buttons under the town. */
export function TownDock(props: {
  loading: boolean;
  toys: number;
  gifts: number;
  onWish: () => void;
  onBuild: () => void;
  onToybox: () => void;
  onGift: () => void;
}) {
  return (
    <>
      <button className="big-button next wt-wish" style={{ '--game-color': '#ffd84f' } as CSSProperties} onClick={props.onWish} disabled={props.loading}>
        ✨ Make a wish
      </button>
      <button className="big-button wt-side wt-build" onClick={props.onBuild} aria-label="Build with blocks">
        <span aria-hidden>🧱</span>
        <b>Build</b>
      </button>
      <button className="big-button wt-side" onClick={props.onToybox} aria-label={`Toybox, ${props.toys}`}>
        <span aria-hidden>🧸</span>
        <b>{props.toys}</b>
      </button>
      <button className={`big-button wt-side${props.gifts > 0 ? ' has-gift' : ''}`} onClick={props.onGift} aria-label={`Presents, ${props.gifts}`}>
        <span aria-hidden>🎁</span>
        <b>{props.gifts}</b>
      </button>
    </>
  );
}

/** A tapped thing: what can she do with it? */
export function ThingBar(props: { shiny: boolean; onGold: () => void; onMove: () => void; onTurn: () => void; onPutAway: () => void; onDone: () => void }) {
  return (
    <div className="wt-bar" aria-label="Things to do">
      {props.shiny && (
        <button className="big-button wt-small wt-gold" onClick={props.onGold}>
          <span aria-hidden>✨</span> Gold
        </button>
      )}
      <button className="big-button wt-small" onClick={props.onMove}>
        <span aria-hidden>✋</span> Move
      </button>
      <button className="big-button wt-small" onClick={props.onTurn}>
        <span aria-hidden>🔄</span> Turn
      </button>
      <button className="big-button wt-small" onClick={props.onPutAway}>
        <span aria-hidden>🧸</span> Put away
      </button>
      <button className="wt-round" onClick={props.onDone} aria-label="Done">
        ✓
      </button>
    </div>
  );
}

/** Building: block picker on top, tools below. `tool` is a block, or 'take'. */
export function BuildDock(props: {
  bag: number;
  /** Blocks she has met */
  known: string;
  tool: string;
  canUndo: boolean;
  planning: boolean;
  onTool: (tool: string) => void;
  onUndo: () => void;
  onPlans: () => void;
  onWish: () => void;
  onDone: () => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    row.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [props.tool]);
  return (
    <div className="wt-builder">
      <div ref={row} className="wt-blocks" role="group" aria-label="Blocks">
        {BLOCKS.filter((b) => props.known.includes(b.ch)).map((b) => (
          <button key={b.ch} className={`wt-block${props.tool === b.ch ? ' on' : ''}`} aria-label={b.name} aria-pressed={props.tool === b.ch} onClick={() => props.onTool(b.ch)}>
            <img src={blockIcon(b.ch)} alt="" draggable={false} />
          </button>
        ))}
      </div>
      <div className="wt-tools">
        <button className={`wt-tool${props.tool === 'take' ? ' on' : ''}`} onClick={() => props.onTool('take')} aria-label="Take a block away" aria-pressed={props.tool === 'take'}>
          🔨
        </button>
        <button className="wt-tool" onClick={props.onUndo} disabled={!props.canUndo} aria-label="Undo">
          ↩
        </button>
        <button className={`wt-tool${props.planning ? ' on' : ''}`} onClick={props.onPlans} aria-label="Shapes to fill in">
          📐
        </button>
        <button className={`wt-tool wt-more${props.bag === 0 ? ' empty' : ''}`} onClick={props.onWish} aria-label="Spell a word for more blocks">
          ✨<small>+10</small>
        </button>
        <button className="wt-tool wt-ok" onClick={props.onDone} aria-label="Done building">
          ✓
        </button>
      </div>
    </div>
  );
}

/** The sun has set: everybody sleeps until tomorrow. */
export function SleepDock({ onHome }: { onHome: () => void }) {
  return (
    <>
      <span className="wt-hint">😴 Good night! See you tomorrow!</span>
      <button className="big-button wt-small" onClick={onHome}>
        🏠 Home
      </button>
    </>
  );
}
