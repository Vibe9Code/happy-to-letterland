import type { CSSProperties } from 'react';
import { setMuted, sfx, stopSpeech } from '../engine/audio';
import { updateSettings, useProgress } from '../engine/progress';

interface Props {
  /** Screen title (hidden on the home screen) */
  title?: string;
  /** Colour of the home button (the game's colour) */
  color?: string;
  /** Shows the 🏠 button when given */
  onHome?: () => void;
}

export function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5.5 10v9.5h13V10" />
      <path d="M10 19.5v-5h4v5" />
    </svg>
  );
}

export function SpeakerIcon({ off = false }: { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path className="filled" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      {off ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      ) : (
        <>
          <path d="M15.5 9a4 4 0 0 1 0 6" />
          <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
        </>
      )}
    </svg>
  );
}

export function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path className="filled" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle className="filled" cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
    </svg>
  );
}

/** Slim white top bar (same layout as the Numberblocks game): home · title · ⭐ count · 🌙 galaxy · sound. */
export function TopBar({ title, color, onHome }: Props) {
  const { stars, settings } = useProgress();
  return (
    <header className="top-bar" style={color ? ({ '--game-color': color } as CSSProperties) : undefined}>
      {onHome ? (
        <button
          className="icon-button home-button"
          aria-label="Back to all games"
          onClick={() => {
            stopSpeech();
            sfx('tap');
            onHome();
          }}
        >
          <HomeIcon />
        </button>
      ) : (
        <a className="icon-button home-button playtime-link" href="https://vibe9code.github.io/" aria-label="Back to Playtime">
          <HomeIcon />
          <span>Playtime</span>
        </a>
      )}
      <h1 className="screen-title">{title ?? ''}</h1>
      <div className="top-actions">
        <span className="star-counter" aria-label={`${stars} stars`}>
          <StarIcon />
          {stars}
        </span>
        <button
          className="icon-button theme-toggle"
          aria-label={settings.galaxy ? 'Switch to Day Mode' : 'Switch to Galaxy Dark Mode'}
          aria-pressed={settings.galaxy}
          onClick={() => {
            sfx('pop');
            updateSettings({ galaxy: !settings.galaxy });
          }}
        >
          {settings.galaxy ? <SunIcon /> : <MoonIcon />}
        </button>
        <button
          className={`icon-button sound-toggle${settings.sound ? '' : ' is-off'}`}
          aria-label={settings.sound ? 'Turn sound off' : 'Turn sound on'}
          aria-pressed={!settings.sound}
          onClick={() => {
            const on = !settings.sound;
            setMuted(!on);
            updateSettings({ sound: on });
            if (on) sfx('tap');
          }}
        >
          <SpeakerIcon off={!settings.sound} />
        </button>
      </div>
    </header>
  );
}
