import { useState } from 'react';
import { BLOCK_BY_CH } from '../data/blocks';
import { CRITTER_BY_ID, CRITTERS, HOME_BLOCKS, MAX_HEARTS } from '../data/critters';
import { wordPicture } from '../data/models/picture';
import { PATTERNS } from '../data/patterns';
import { homeProgress } from '../engine/critters';
import type { Ask, Resident, TownState } from '../engine/townState';
import { blockIcon } from '../three/blockArt';
import { critterPicture } from '../three/critterArt';

/** A critter moved in: who is it, and which block does it bring? */
export function ArrivalSheet({ guest, onClose }: { guest: Resident; onClose: () => void }) {
  const c = CRITTER_BY_ID[guest.id];
  return (
    <div className="wt-sheet wt-center" role="dialog" aria-label="A new friend">
      <div className="wt-sheet-card anim-pop">
        <h2>🎉 A new friend! 🎉</h2>
        <img className="wt-critter big anim-bounce" src={critterPicture(c.id)} alt="" />
        <p className="wt-brings">
          <span>Look what I brought:</span>
          <img src={blockIcon(c.brings)} alt={`${BLOCK_BY_CH[c.brings].name} block`} />
        </p>
        <div className="wt-sheet-actions">
          <button className="big-button next" onClick={onClose}>
            Hooray! ▶
          </button>
        </div>
      </div>
    </div>
  );
}

/** A critter asks for something. The word is only spoken. */
export function AskSheet({ ask, onYes, onHear, onClose }: { ask: Ask; onYes: () => void; onHear: () => void; onClose: () => void }) {
  const spell = ask.kind === 'make' || ask.kind === 'gold';
  return (
    <div className="wt-sheet" role="dialog" aria-label="A friend asks">
      <div className="wt-sheet-card anim-pop">
        <div className="wt-ask">
          <img className="wt-critter" src={critterPicture(ask.critter)} alt="" />
          <button className="wt-bubble" onClick={onHear} aria-label="Hear it again">
            {spell && <img className="wt-ask-picture" src={wordPicture(ask.word, true)} alt="" />}
            {ask.kind === 'build' && (
              <span className="wt-ask-blocks">
                {ask.n} × <img src={blockIcon(ask.block)} alt={BLOCK_BY_CH[ask.block].name} />
              </span>
            )}
            {ask.kind === 'tower' && (
              <span className="wt-ask-blocks">
                <span className="wt-ask-tower" aria-hidden>
                  {Array.from({ length: ask.n }, (_, i) => (
                    <img key={i} src={blockIcon('d')} alt="" />
                  ))}
                </span>
                {ask.n} high
              </span>
            )}
            <small>🔊</small>
          </button>
        </div>
        <div className="wt-sheet-actions">
          <button className="big-button next" onClick={onYes}>
            {spell ? '✏️ Spell it!' : '🧱 Build it!'}
          </button>
          <button className="big-button wt-small" onClick={onClose}>
            Later
          </button>
        </div>
      </div>
    </div>
  );
}

/** One page per critter: a dark shape with what it needs, or the friend with its hearts. */
export function CritterBook(props: {
  town: TownState;
  first: string;
  /** She taps one of the two things: spell it, or move it if she has it */
  onThing: (critter: string, wordId: string, have: boolean) => void;
  onBlocks: (critter: string) => void;
  onTogether: () => void;
  onName: (critter: string) => void;
  onHello: (critter: string) => void;
  onClose: () => void;
}) {
  const [page, setPage] = useState(() => Math.max(0, CRITTERS.findIndex((c) => c.id === props.first)));
  const c = CRITTERS[page];
  const friend = props.town.critters.find((r) => r.id === c.id);
  const home = homeProgress(props.town, c);
  const turn = (by: number) => setPage((p) => (p + by + CRITTERS.length) % CRITTERS.length);
  return (
    <div className="wt-sheet" role="dialog" aria-label="Friends book">
      <div className="wt-sheet-card anim-pop">
        <h2>
          📖 {props.town.critters.length} of {CRITTERS.length} friends
        </h2>
        <div className="wt-page">
          <button className="wt-round" onClick={() => turn(-1)} aria-label="Page before">
            ◀
          </button>
          {friend ? (
            <button className="wt-portrait" onClick={() => props.onHello(c.id)} aria-label={`Say hello to ${c.name}`}>
              <img className="wt-critter" src={critterPicture(c.id)} alt="" />
            </button>
          ) : (
            <span className="wt-portrait dark" aria-label="Not here yet">
              <img className="wt-critter" src={critterPicture(c.id, true)} alt="" />
              <b>?</b>
            </span>
          )}
          <button className="wt-round" onClick={() => turn(1)} aria-label="Next page">
            ▶
          </button>
        </div>
        {friend ? (
          <>
            {friend.named && <p className="wt-name">{c.name}</p>}
            <p className="wt-hearts" aria-label={`${friend.hearts} hearts`}>
              {'❤️'.repeat(friend.hearts)}
              {'🤍'.repeat(MAX_HEARTS - friend.hearts)}
            </p>
            <p className="wt-family">
              {PATTERNS[c.family].emoji} {PATTERNS[c.family].heart} <img src={blockIcon(c.brings)} alt={BLOCK_BY_CH[c.brings].name} />
            </p>
          </>
        ) : (
          <>
            <div className="wt-needs">
              {c.needs.map((id, i) => (
                <button key={id} className={`wt-need${home.things[i] ? ' have' : ''}`} onClick={() => props.onThing(c.id, id, home.things[i])} aria-label={home.things[i] ? 'You have it. Move it' : 'Spell it'}>
                  <img src={wordPicture(id, true)} alt="" />
                  <small>{home.things[i] ? '✅' : '✏️'}</small>
                </button>
              ))}
              <button className={`wt-need${home.blocks >= HOME_BLOCKS ? ' have' : ''}`} onClick={() => props.onBlocks(c.id)} aria-label={`${home.blocks} of ${HOME_BLOCKS} ${BLOCK_BY_CH[c.block].name} blocks`}>
                <img src={blockIcon(c.block)} alt="" />
                <small>{home.blocks >= HOME_BLOCKS ? '✅' : `${home.blocks} of ${HOME_BLOCKS}`}</small>
              </button>
            </div>
            {home.done === 3 && (
              <button className="wt-together" onClick={props.onTogether}>
                🧲 Put them close together!
              </button>
            )}
          </>
        )}
        <div className="wt-sheet-actions">
          {friend && !friend.named && (
            <button className="big-button next wt-small" onClick={() => props.onName(c.id)}>
              ✏️ Spell my name
            </button>
          )}
          <button className="big-button wt-small" onClick={props.onClose}>
            ✕ Close
          </button>
        </div>
      </div>
    </div>
  );
}
