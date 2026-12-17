import { HeartWord } from '../components/HeartWord';
import { sfx, speak } from '../engine/audio';
import { daysUntil, useActiveList } from '../engine/lists';
import { useProgress, wordStatus } from '../engine/progress';
import { GAME_ORDER, GAMES } from '../games/registry';
import type { Route } from '../routes';
import './Home.css';

function countdownLabel(days: number | null): string | null {
  if (days === null || days < 0) return null;
  if (days === 0) return 'Spelling test today!';
  if (days === 1) return 'Spelling test tomorrow';
  return `Spelling test in ${days} days`;
}

/** Child-facing home: Star Quest, game tiles, garden, this week's words. */
export function Home({ navigate }: { navigate: (r: Route) => void }) {
  const state = useProgress();
  const { list, entries } = useActiveList();
  const name = state.settings.childName.trim();
  const countdown = countdownLabel(daysUntil(list.dictationDate));

  // Unique entries (a list might repeat a word).
  const seen = new Set<string>();
  const weekWords = entries.filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true)));

  return (
    <div className="home">
      <button className="home-grownups" onClick={() => navigate({ name: 'parent' })} aria-label="Grown-ups area">
        Grown-ups
      </button>

      <header className="home-top">
        <h1 className="home-hi">{name ? `Hi, ${name}!` : 'Hi!'}</h1>
        <div className="home-chips">
          {countdown && <span className="home-chip countdown">📝 {countdown}</span>}
          <span className="home-chip seeds" aria-label={`${state.seeds} seeds`}>
            🌱 {state.seeds}
          </span>
        </div>
      </header>

      {!name && (
        <button className="home-setup" onClick={() => navigate({ name: 'parent' })}>
          👋 Grown-ups: tap here to set up
        </button>
      )}

      <button
        className="home-quest"
        onClick={() => {
          sfx('chime');
          speak("Today's Star Quest! Let's go!");
          navigate({ name: 'quest' });
        }}
      >
        <span className="home-quest-star" aria-hidden>
          ⭐
        </span>
        Today's Star Quest
      </button>

      <div className="home-tiles">
        {GAME_ORDER.map((id) => {
          const g = GAMES[id];
          return (
            <button
              key={id}
              className="home-tile"
              style={{ background: g.color }}
              onClick={() => {
                sfx('tap');
                speak(g.intro);
                navigate({ name: 'game', game: id });
              }}
            >
              <span className="home-tile-emoji" aria-hidden>
                {g.emoji}
              </span>
              <span className="home-tile-title">{g.title}</span>
            </button>
          );
        })}
        <button
          className="home-tile garden"
          onClick={() => {
            sfx('tap');
            speak('My garden');
            navigate({ name: 'garden' });
          }}
        >
          <span className="home-tile-emoji" aria-hidden>
            🌻
          </span>
          <span className="home-tile-title">My Garden</span>
        </button>
      </div>

      {weekWords.length > 0 && (
        <section className="home-words" aria-label="This week's words">
          <h2>{list.title || "This week's words"}</h2>
          <div className="home-word-chips">
            {weekWords.map((e) => {
              const status = wordStatus(e.id);
              return (
                <button key={e.id} className={`home-word ${status}`} onClick={() => speak(e.word)} aria-label={`${e.word}, ${status}`}>
                  <HeartWord entry={e} size="md" />
                  {status === 'mastered' && (
                    <span className="home-word-tick" aria-hidden>
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="home-legend" aria-hidden>
            <span className="home-legend-item new">new</span>
            <span className="home-legend-item growing">growing</span>
            <span className="home-legend-item mastered">✓ learned</span>
          </div>
        </section>
      )}
    </div>
  );
}
