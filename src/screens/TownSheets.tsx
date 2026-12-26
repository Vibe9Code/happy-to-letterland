import type { ReactNode } from 'react';
import { BLUEPRINTS } from '../data/blocks';
import { wordPicture } from '../data/models/picture';
import { wordFor } from '../data/town';
import type { TownThing } from '../engine/townState';
import type { WordEntry } from '../types';

function Sheet({ label, title, children, actions }: { label: string; title: string; children: ReactNode; actions: ReactNode }) {
  return (
    <div className="wt-sheet" role="dialog" aria-label={label}>
      <div className="wt-sheet-card anim-pop">
        <h2>{title}</h2>
        {children}
        <div className="wt-sheet-actions">{actions}</div>
      </div>
    </div>
  );
}

function Close({ onClose }: { onClose: () => void }) {
  return (
    <button className="big-button wt-small" onClick={onClose}>
      ✕ Close
    </button>
  );
}

/** Three pictures to choose from. The words are only spoken, never written. */
export function WishSheet({ wishes, onPick, onHear, onClose }: { wishes: WordEntry[]; onPick: (w: WordEntry) => void; onHear: () => void; onClose: () => void }) {
  return (
    <Sheet
      label="Make a wish"
      title="What do you wish for?"
      actions={
        <>
          <button className="big-button wt-small" onClick={onHear}>
            🔊 Hear them
          </button>
          <Close onClose={onClose} />
        </>
      }
    >
      <div className="wt-clouds">
        {wishes.map((w, i) => (
          <button key={w.id} className="wt-cloud" style={{ animationDelay: `${-i * 0.8}s` }} aria-label={`Wish ${i + 1}`} onClick={() => onPick(w)}>
            <img src={wordPicture(w.id, true)} alt="" />
          </button>
        ))}
      </div>
    </Sheet>
  );
}

export function ToyboxSheet({ toys, hidden, onPick, onClose }: { toys: TownThing[]; hidden: Set<string>; onPick: (t: TownThing) => void; onClose: () => void }) {
  return (
    <Sheet label="Toybox" title="🧸 Toybox" actions={<Close onClose={onClose} />}>
      {toys.length === 0 ? (
        <p>Empty! Things you put away wait here.</p>
      ) : (
        <div className="wt-toys">
          {toys.map((t) => (
            <button key={t.uid} className="wt-toy" aria-label={wordFor(t.id)} onClick={() => onPick(t)}>
              <img src={wordPicture(t.id, hidden.has(t.id))} alt="" />
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}

/** Blueprints: see-through shapes she can fill in. */
export function PlanSheet({ active, onPick, onStop, onClose }: { active: boolean; onPick: (id: string) => void; onStop: () => void; onClose: () => void }) {
  return (
    <Sheet
      label="Shapes to fill in"
      title="What shall we build?"
      actions={
        <>
          {active && (
            <button className="big-button wt-small" onClick={onStop}>
              🧽 No shape
            </button>
          )}
          <Close onClose={onClose} />
        </>
      }
    >
      <div className="wt-plans">
        {BLUEPRINTS.map((b) => (
          <button key={b.id} className="wt-plan" aria-label={b.name} onClick={() => onPick(b.id)}>
            <span aria-hidden>{b.emoji}</span>
            <small>🧱 {b.cells.length}</small>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
