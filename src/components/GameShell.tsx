import type { CSSProperties, ReactNode } from 'react';
import type { FriendId } from '../data/friends';
import { Friend, type Mood } from './Friend';
import { SpeakerIcon, TopBar } from './TopBar';

interface Props {
  title: string;
  emoji?: string;
  /** Game colour (home button, speaker button, accents). See src/games/meta.ts */
  color?: string;
  /** Rounds completed / total → progress dots */
  progress?: { current: number; total: number };
  onExit: () => void;
  /** Speaker button in the prompt pill: hear the word / question again */
  onReplay?: () => void;
  /** The question, shown in the white prompt pill under the dots (Numberblocks-style) */
  prompt?: ReactNode;
  /** Helper friend shown at the left of the prompt pill */
  friend?: FriendId;
  friendMood?: Mood;
  children: ReactNode;
}

/**
 * Shared game frame (Numberblocks layout):
 * top bar → progress dots → prompt pill (speaker · friend · question) → game body.
 * Inside the body, games put their scene in a `.play-panel` and their answers in an `.answer-row`.
 */
export function GameShell({ title, color, progress, onExit, onReplay, prompt, friend, friendMood = 'happy', children }: Props) {
  return (
    <div className="game-shell" style={color ? ({ '--game-color': color } as CSSProperties) : undefined}>
      <TopBar title={title} color={color} onHome={onExit} />
      <div className="game-main">
        {progress && (
          <div className="progress-dots" aria-label={`Round ${Math.min(progress.current + 1, progress.total)} of ${progress.total}`}>
            {Array.from({ length: progress.total }, (_, i) => (
              <span key={i} className={i < progress.current ? 'dot done' : i === progress.current ? 'dot now' : 'dot'} />
            ))}
          </div>
        )}
        {(prompt || onReplay) && (
          <div className="prompt-pill">
            {onReplay && (
              <button className="speak-button" aria-label="Hear it again" onClick={onReplay}>
                <SpeakerIcon />
              </button>
            )}
            {friend && (
              <span className="prompt-friend" key={friendMood}>
                <Friend id={friend} mood={friendMood} />
              </span>
            )}
            {prompt && <span className="prompt-text">{prompt}</span>}
          </div>
        )}
        <main className="game-body">{children}</main>
      </div>
    </div>
  );
}
