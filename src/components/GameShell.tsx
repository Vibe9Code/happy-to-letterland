import type { ReactNode } from 'react';
import { sfx, stopSpeech } from '../engine/audio';

interface Props {
  title: string;
  emoji: string;
  /** Rounds completed / total → progress dots */
  progress?: { current: number; total: number };
  onExit: () => void;
  /** Shows a big 🔊 "hear it again" button in the header */
  onReplay?: () => void;
  children: ReactNode;
}

/** Shared game frame: back button, title, progress dots, replay. Fills the screen. */
export function GameShell({ title, emoji, progress, onExit, onReplay, children }: Props) {
  return (
    <div className="game-shell">
      <header className="game-header">
        <button
          className="icon-btn"
          aria-label="Back to home"
          onClick={() => {
            stopSpeech();
            sfx('tap');
            onExit();
          }}
        >
          🏠
        </button>
        <div className="game-title">
          <span aria-hidden>{emoji}</span> {title}
        </div>
        {progress && (
          <div className="progress-dots" aria-label={`Round ${progress.current + 1} of ${progress.total}`}>
            {Array.from({ length: progress.total }, (_, i) => (
              <span key={i} className={i < progress.current ? 'dot done' : i === progress.current ? 'dot now' : 'dot'} />
            ))}
          </div>
        )}
        {onReplay ? (
          <button className="icon-btn replay" aria-label="Hear it again" onClick={onReplay}>
            🔊
          </button>
        ) : (
          <span className="icon-btn-spacer" />
        )}
      </header>
      <main className="game-body">{children}</main>
    </div>
  );
}
