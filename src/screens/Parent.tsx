import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties, type PointerEvent } from 'react';
import { Friend } from '../components/Friend';
import { PinModal } from '../components/PinModal';
import { TopBar } from '../components/TopBar';
import { FRIEND_ORDER, FRIENDS, friendName, setFriendName, type FriendId } from '../data/friends';
import { PATTERN_ORDER, PATTERNS } from '../data/patterns';
import { WORD_BANK, WORDS_BY_ID } from '../data/words';
import { currentVoiceName, englishVoices, isFemaleVoice, setVoiceName, speak, stopSpeech } from '../engine/audio';
import { resolveWord } from '../engine/chunker';
import { useActiveList } from '../engine/lists';
import {
  claimDailyTreat,
  exportBackup,
  hasCopyBeforeV7,
  importBackup,
  restoreCopyBeforeV7,
  localDate,
  MAX_PLAYS_PER_GAME_PER_DAY,
  resetDailyProgress,
  resetProgress,
  setListOverride,
  splitTreat,
  todayDaily,
  TOWN_MINUTES,
  unclaimDailyTreat,
  updateSettings,
  updateTreatGoal,
  useProgress,
  wordStatus,
  type Tier,
  type WordProgress,
} from '../engine/progress';
import { GAMES, type GameId } from '../games/registry';
import { LEGACY_GAME_NAMES } from '../games/meta';
import './Parent.css';

const HOLD_MS = 2000;

/** Grown-ups area, behind a press-and-hold gate. Unlocked state lives only in this component. */
export function Parent({ onExit }: { onExit: () => void }) {
  const [unlocked, setUnlocked] = useState(false);
  const exit = () => {
    stopSpeech();
    onExit();
  };
  return unlocked ? <ParentArea onExit={exit} /> : <ParentGate onUnlock={() => setUnlocked(true)} onExit={exit} />;
}

/* ------------------------------------------------------------------ */
/* Gate                                                                */
/* ------------------------------------------------------------------ */

function ParentGate({ onUnlock, onExit }: { onUnlock: () => void; onExit: () => void }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | null>(null);

  const stop = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  const start = (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    // Keep receiving pointer events even if the finger drifts slightly.
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* not supported */
    }
    stop();
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      onUnlock();
    }, HOLD_MS);
  };

  return (
    <div className="parent-screen">
      <TopBar title="Grown-ups" onHome={onExit} />
      <main className="parent-gate">
        <div className="parent-gate-card">
          <div className="parent-gate-friend" aria-hidden>
            <Friend id="pip" mood={holding ? 'think' : 'happy'} />
          </div>
          <h1>Grown-ups only</h1>
          <p>Press and hold the button for 2 seconds.</p>
          <button
            className={`parent-hold ${holding ? 'holding' : ''}`}
            style={{ '--hold-ms': `${HOLD_MS}ms` } as CSSProperties}
            onPointerDown={start}
            onPointerUp={stop}
            onPointerLeave={stop}
            onPointerCancel={stop}
            onContextMenu={(e) => e.preventDefault()}
            aria-label="Press and hold for 2 seconds to open the grown-ups area"
          >
            <svg className="parent-hold-ring" viewBox="0 0 120 120" aria-hidden>
              <circle className="parent-hold-track" cx="60" cy="60" r="52" pathLength={100} />
              <circle className="parent-hold-fill" cx="60" cy="60" r="52" pathLength={100} />
            </svg>
            <span className="parent-hold-icon" aria-hidden>
              {holding ? '🔓' : '🔒'}
            </span>
            <span className="parent-hold-label">{holding ? 'Keep holding…' : 'Hold'}</span>
          </button>
          <button className="parent-gate-back" onClick={onExit}>
            Back to the game
          </button>
        </div>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Parent area                                                         */
/* ------------------------------------------------------------------ */

function ParentArea({ onExit }: { onExit: () => void }) {
  return (
    <div className="parent-screen">
      <TopBar title="Grown-ups" onHome={onExit} />
      <main className="parent">
        <SettingsSection />
        <TreatGoalSection />
        <VoiceSection />
        <FriendsSection />
        <ListSection />
        <DiarySection />
        <ProgressSection />
        <BackupSection />
        <p className="parent-foot">All progress is stored only on this device. Nothing is sent anywhere.</p>
        <div className="parent-actions center">
          <button className="parent-btn" onClick={onExit}>
            ← Back to the game
          </button>
        </div>
      </main>
    </div>
  );
}

/* 1. Name + keyboard ------------------------------------------------ */

function SettingsSection() {
  const { settings } = useProgress();
  return (
    <section className="parent-card">
      <h2>🧒 Child</h2>
      <label className="parent-field">
        <span>Child's first name (shown on the home screen, stored only on this device)</span>
        <input
          type="text"
          value={settings.childName}
          maxLength={30}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Name"
          onChange={(e) => updateSettings({ childName: e.target.value })}
        />
      </label>
      <div className="parent-field">
        <span>On-screen keyboard layout</span>
        <div className="parent-toggle" role="group" aria-label="Keyboard layout">
          {(['abc', 'qwerty'] as const).map((k) => (
            <button
              key={k}
              className={settings.keyboard === k ? 'active' : ''}
              aria-pressed={settings.keyboard === k}
              onClick={() => updateSettings({ keyboard: k })}
            >
              {k === 'abc' ? 'ABC' : 'QWERTY'}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* 1a. Daily treat goal (PIN-protected) ------------------------------ */

const TARGET_PRESETS = [6, 9, 12, 15, 18];
const TREAT_PRESETS = ['🍬 1 candy', '📺 10 min cartoons', '🛝 Trip to the park', '🍦 Ice cream', '📖 Extra story'];

function TreatGoalSection() {
  const state = useProgress();
  const { treatGoal } = state;
  const daily = todayDaily(state);
  const { icon, label } = splitTreat(treatGoal.treat);
  const [unlocked, setUnlocked] = useState(false);
  const [pinDialog, setPinDialog] = useState<null | { mode: 'verify' | 'create'; action: 'unlock' | 'enable' | 'claim' | 'change-pin' }>(null);
  const [msg, setMsg] = useState('');

  const hasPin = treatGoal.pin.length === 4;
  const reached = daily.stars >= treatGoal.target;
  const playEntries = Object.entries(daily.plays).filter(([, count]) => count > 0);

  const handlePinSuccess = (pin: string) => {
    const action = pinDialog?.action;
    setPinDialog(null);
    if (action === 'enable') {
      updateTreatGoal({ pin, enabled: true });
      setUnlocked(true);
      setMsg('Daily treat goal is on! PIN saved.');
    } else if (action === 'unlock') {
      if (!hasPin) updateTreatGoal({ pin });
      setUnlocked(true);
      setMsg('');
    } else if (action === 'claim') {
      if (!hasPin) updateTreatGoal({ pin });
      claimDailyTreat();
      setUnlocked(true);
      setMsg('Marked as given today ✓');
    } else if (action === 'change-pin') {
      updateTreatGoal({ pin });
      setMsg('4-digit PIN updated ✓');
    }
  };

  return (
    <section className="parent-card">
      <h2>🍬 Daily treat goal</h2>
      <p className="parent-note">
        Set a daily star target for a real-life treat. One Star Quest earns up to 9 ⭐ and Book Buddy gives 3 ⭐. Each
        game counts at most {MAX_PLAYS_PER_GAME_PER_DAY} times a day toward the treat, and the jar resets at midnight.
      </p>

      {!unlocked ? (
        <div className="parent-treat-locked">
          <div className="parent-treat-summary">
            <span className={`parent-status ${treatGoal.enabled ? (reached && !daily.claimed ? 'growing' : 'mastered') : ''}`}>
              {treatGoal.enabled ? 'On' : 'Off'}
            </span>
            <span>
              {icon} <strong>{label}</strong> · {treatGoal.target} ⭐ / day
            </span>
            {treatGoal.enabled && (
              <span className="parent-note">
                Today: <strong>{daily.stars} / {treatGoal.target} ⭐</strong>
                {daily.claimed ? ' · Treat given ✓' : reached ? ' · Ready for treat!' : ''}
              </span>
            )}
          </div>
          <div className="parent-actions">
            {!hasPin && !treatGoal.enabled ? (
              <button
                type="button"
                className="parent-btn primary"
                onClick={() => {
                  setMsg('');
                  setPinDialog({ mode: 'create', action: 'enable' });
                }}
              >
                🔐 Set PIN &amp; turn on
              </button>
            ) : (
              <>
                {treatGoal.enabled && reached && !daily.claimed && (
                  <button
                    type="button"
                    className="parent-btn good"
                    onClick={() => {
                      setMsg('');
                      setPinDialog({ mode: hasPin ? 'verify' : 'create', action: 'claim' });
                    }}
                  >
                    🔐 Treat given ✓
                  </button>
                )}
                <button
                  type="button"
                  className="parent-btn primary"
                  onClick={() => {
                    setMsg('');
                    setPinDialog({ mode: hasPin ? 'verify' : 'create', action: 'unlock' });
                  }}
                >
                  🔐 Enter PIN to edit
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="parent-treat-open">
          <div className="parent-field">
            <span>Daily treat goal</span>
            <div className="parent-toggle" role="group" aria-label="Daily treat goal on or off">
              <button
                type="button"
                className={!treatGoal.enabled ? 'active' : ''}
                aria-pressed={!treatGoal.enabled}
                onClick={() => updateTreatGoal({ enabled: false })}
              >
                Off
              </button>
              <button
                type="button"
                className={treatGoal.enabled ? 'active' : ''}
                aria-pressed={treatGoal.enabled}
                onClick={() => updateTreatGoal({ enabled: true })}
              >
                On
              </button>
            </div>
          </div>

          <div className="parent-field">
            <span>Stars needed each day</span>
            <div className="parent-target-row">
              <button
                type="button"
                className="parent-btn small"
                disabled={treatGoal.target <= 3}
                onClick={() => updateTreatGoal({ target: treatGoal.target - 1 })}
                aria-label="Decrease target by 1 star"
              >
                −
              </button>
              <strong className="parent-target-val">⭐ {treatGoal.target}</strong>
              <button
                type="button"
                className="parent-btn small"
                disabled={treatGoal.target >= 50}
                onClick={() => updateTreatGoal({ target: treatGoal.target + 1 })}
                aria-label="Increase target by 1 star"
              >
                +
              </button>
              <div className="parent-presets" role="group" aria-label="Quick star targets">
                {TARGET_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={treatGoal.target === n ? 'parent-chip on' : 'parent-chip'}
                    onClick={() => updateTreatGoal({ target: n })}
                  >
                    {n} ⭐
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="parent-field">
            <span>Treat (shown on the home screen and celebration)</span>
            <input
              type="text"
              value={treatGoal.treat}
              maxLength={40}
              autoComplete="off"
              placeholder="🍬 1 candy"
              onChange={(e) => updateTreatGoal({ treat: e.target.value })}
            />
          </label>
          <div className="parent-presets" aria-label="Treat ideas">
            {TREAT_PRESETS.map((idea) => (
              <button
                key={idea}
                type="button"
                className={treatGoal.treat.trim() === idea ? 'parent-chip on' : 'parent-chip'}
                onClick={() => updateTreatGoal({ treat: idea })}
              >
                {idea}
              </button>
            ))}
          </div>

          <div className="parent-treat-today">
            <div>
              <strong>Today:</strong> ⭐ {daily.stars} / {treatGoal.target}
              {daily.claimed ? ' · Treat given ✓' : reached ? ' · 🎉 Goal reached!' : ''}
            </div>
            {playEntries.length > 0 && (
              <div className="parent-treat-plays">
                {playEntries.map(([gid, count]) => (
                  <span key={gid} className={count >= MAX_PLAYS_PER_GAME_PER_DAY ? 'parent-play-pill is-cap' : 'parent-play-pill'}>
                    {gameName(gid)}: {count}/{MAX_PLAYS_PER_GAME_PER_DAY}
                  </span>
                ))}
              </div>
            )}
            <div className="parent-actions">
              {!daily.claimed && reached && (
                <button
                  type="button"
                  className="parent-btn good"
                  onClick={() => {
                    claimDailyTreat();
                    setMsg('Treat marked as given today ✓');
                  }}
                >
                  Treat given ✓
                </button>
              )}
              {daily.claimed && (
                <button
                  type="button"
                  className="parent-btn small"
                  onClick={() => {
                    unclaimDailyTreat();
                    setMsg('Treat unmarked.');
                  }}
                >
                  Undo treat given
                </button>
              )}
              {(daily.stars > 0 || daily.claimed) && (
                <button
                  type="button"
                  className="parent-btn small"
                  onClick={() => {
                    resetDailyProgress();
                    setMsg("Today's treat jar reset to 0.");
                  }}
                >
                  Reset today's jar
                </button>
              )}
              <button
                type="button"
                className="parent-btn small"
                onClick={() => {
                  setMsg('');
                  setPinDialog({ mode: 'create', action: 'change-pin' });
                }}
              >
                🔑 Change 4-digit PIN
              </button>
            </div>
          </div>
        </div>
      )}

      {msg && <p className="parent-msg ok">{msg}</p>}

      {pinDialog && (
        <PinModal
          mode={pinDialog.mode}
          expectedPin={treatGoal.pin}
          title={
            pinDialog.action === 'enable'
              ? 'Choose a 4-digit PIN'
              : pinDialog.action === 'change-pin'
                ? 'Choose a new 4-digit PIN'
                : pinDialog.action === 'claim'
                  ? 'Mark treat given'
                  : 'Enter grown-up PIN'
          }
          subtitle={
            pinDialog.action === 'enable'
              ? 'This PIN protects the treat goal and "Treat given" button.'
              : pinDialog.action === 'claim'
                ? `Enter your PIN after giving ${label}.`
                : undefined
          }
          onSuccess={handlePinSuccess}
          onCancel={() => setPinDialog(null)}
        />
      )}
    </section>
  );
}

/* 1b. Voice + extra words ------------------------------------------- */

function VoiceSection() {
  const { settings } = useProgress();
  const [voices, setVoices] = useState(() => englishVoices());
  const [using, setUsing] = useState(() => currentVoiceName());

  // Voices load late on some browsers.
  useEffect(() => {
    if (typeof speechSynthesis === 'undefined') return;
    const refresh = () => {
      setVoices(englishVoices());
      setUsing(currentVoiceName());
    };
    refresh();
    speechSynthesis.addEventListener?.('voiceschanged', refresh);
    const t = window.setTimeout(refresh, 800);
    return () => {
      speechSynthesis.removeEventListener?.('voiceschanged', refresh);
      window.clearTimeout(t);
    };
  }, []);

  const choose = (name: string) => {
    updateSettings({ voiceName: name });
    setVoiceName(name);
    setUsing(currentVoiceName());
    speak('Hello! Let’s spell coin. c, o, i, n. coin!');
  };

  return (
    <section className="parent-card">
      <h2>🔊 Voice &amp; words</h2>
      <label className="parent-field">
        <span>Speaking voice (a woman's voice is picked automatically)</span>
        <select value={settings.voiceName} onChange={(e) => choose(e.target.value)}>
          <option value="">Automatic (woman's voice)</option>
          {voices.map((v) => (
            <option key={v.name} value={v.name}>
              {v.name} ({v.lang}){isFemaleVoice(v) ? ' ♀' : ''}
            </option>
          ))}
        </select>
      </label>
      <p className="parent-note">
        Now using: <strong>{using || 'device default'}</strong>{' '}
        <button className="parent-btn small" onClick={() => speak('Hello! Let’s spell coin. c, o, i, n. coin!')}>
          ▶ Test
        </button>
      </p>
      <p className="parent-note">
        On iPhone/iPad, nicer voices can be downloaded in Settings → Accessibility → Spoken Content → Voices → English
        (for example “Serena (Enhanced)” or “Kate (Enhanced)”).
      </p>
      <div className="parent-field">
        <span>Words to practise</span>
        <div className="parent-toggle" role="group" aria-label="Words to practise">
          <button
            className={settings.familyWords ? 'active' : ''}
            aria-pressed={settings.familyWords}
            onClick={() => updateSettings({ familyWords: true })}
          >
            Homework + more like them
          </button>
          <button
            className={!settings.familyWords ? 'active' : ''}
            aria-pressed={!settings.familyWords}
            onClick={() => updateSettings({ familyWords: false })}
          >
            Homework list only
          </button>
        </div>
      </div>
      {settings.familyWords && (
        <div className="parent-field">
          <span>Word level</span>
          <div className="parent-toggle" role="group" aria-label="Word level">
            {(['auto', 1, 2, 3] as Tier[]).map((tier) => (
              <button
                key={String(tier)}
                className={settings.tier === tier ? 'active' : ''}
                aria-pressed={settings.tier === tier}
                onClick={() => updateSettings({ tier })}
              >
                {tier === 'auto' ? 'Auto-Mix' : `Level ${tier}`}
              </button>
            ))}
          </div>
        </div>
      )}
      {settings.familyWords && (
        <p className="parent-note">
          Auto-Mix by mastery starts with Level 1 (short Phonics Decoded 6 & 7 words), adds Level 2 after 10 learned
          words and Level 3 (multi-heart words like handkerchief) after 30. Words she gets wrong come back more often.
        </p>
      )}
    </section>
  );
}

/* 1b. Friends' names ------------------------------------------------ */

function FriendsSection() {
  const [names, setNames] = useState<Record<FriendId, string>>(
    () => Object.fromEntries(FRIEND_ORDER.map((id) => [id, friendName(id)])) as Record<FriendId, string>,
  );
  const [saved, setSaved] = useState(false);

  const change = (id: FriendId, value: string) => {
    setNames((n) => ({ ...n, [id]: value }));
    setFriendName(id, value);
    setSaved(true);
  };

  return (
    <section className="parent-card">
      <h2>🐶 Friends' names</h2>
      <p className="parent-note">Shared with the Numberblocks game on this device. Leave a box empty to use the original name.</p>
      <div className="parent-friends">
        {FRIEND_ORDER.map((id) => (
          <label key={id} className="parent-friend">
            <span className="parent-friend-art" aria-hidden>
              <Friend id={id} />
            </span>
            <span className="parent-friend-text">
              <span className="parent-friend-who">
                {FRIENDS[id].name}, {FRIENDS[id].who}
              </span>
              <input
                type="text"
                value={names[id]}
                maxLength={16}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder={FRIENDS[id].name}
                onChange={(e) => change(id, e.target.value)}
                onBlur={() => setNames((n) => ({ ...n, [id]: friendName(id) }))}
              />
            </span>
          </label>
        ))}
      </div>
      {saved && <p className="parent-msg ok">Saved ✓</p>}
    </section>
  );
}

/* 2. Weekly list ----------------------------------------------------- */

interface Draft {
  title: string;
  date: string;
  selected: string[];
  custom: string;
}

function parseCustom(text: string): { valid: string[]; invalid: string[] } {
  const tokens = text
    .toLowerCase()
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const valid: string[] = [];
  const invalid: string[] = [];
  for (const t of tokens) {
    if (/^[a-z]+$/.test(t)) {
      if (!valid.includes(t)) valid.push(t);
    } else invalid.push(t);
  }
  return { valid, invalid };
}

function ListSection() {
  const { list, isOverride, loading } = useActiveList();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [message, setMessage] = useState('');

  const startEdit = () => {
    setMessage('');
    setDraft({
      title: list.title,
      date: list.dictationDate ?? '',
      selected: list.words.filter((w) => WORDS_BY_ID[w]),
      custom: list.words.filter((w) => !WORDS_BY_ID[w]).join(', '),
    });
  };

  return (
    <section className="parent-card">
      <h2>📚 This week's words</h2>
      {loading ? (
        <p>Loading…</p>
      ) : (
        <div className="parent-current">
          <p>
            <strong>{list.title || '(untitled)'}</strong>
            {list.dictationDate ? ` — dictation on ${list.dictationDate}` : ' — no dictation date set'}
          </p>
          <p className="parent-wordlist">{list.words.join(', ')}</p>
          <p className={isOverride ? 'parent-note warn' : 'parent-note'}>
            {isOverride
              ? 'This device is using your own list (it overrides the published list).'
              : 'This is the published list.'}{' '}
            The published list lives in <code>public/lists/current.json</code> in the repo.
          </p>
          <div className="parent-actions">
            {!draft && (
              <button className="parent-btn primary" onClick={startEdit}>
                Edit list on this device
              </button>
            )}
            {isOverride && (
              <button
                className="parent-btn"
                onClick={() => {
                  setListOverride(null);
                  setDraft(null);
                  setMessage('Now using the published list.');
                }}
              >
                Use the published list
              </button>
            )}
          </div>
          {message && <p className="parent-msg ok">{message}</p>}
        </div>
      )}
      {draft && (
        <ListEditor
          draft={draft}
          setDraft={setDraft}
          onCancel={() => setDraft(null)}
          onSaved={() => {
            setDraft(null);
            setMessage('Saved. This device now uses your list.');
          }}
        />
      )}
    </section>
  );
}

function ListEditor({
  draft,
  setDraft,
  onCancel,
  onSaved,
}: {
  draft: Draft;
  setDraft: (d: Draft) => void;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const { valid, invalid } = parseCustom(draft.custom);
  const customOnly = valid.filter((w) => !draft.selected.includes(w));
  const words = [...draft.selected, ...customOnly];
  const canSave = words.length > 0 && invalid.length === 0;

  const toggle = (id: string) =>
    setDraft({
      ...draft,
      selected: draft.selected.includes(id) ? draft.selected.filter((x) => x !== id) : [...draft.selected, id],
    });

  const save = () => {
    if (!canSave) return;
    setListOverride({
      title: draft.title.trim() || "This week's words",
      ...(draft.date ? { dictationDate: draft.date } : {}),
      words,
    });
    onSaved();
  };

  return (
    <div className="parent-editor">
      <label className="parent-field">
        <span>Title</span>
        <input type="text" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
      </label>
      <label className="parent-field">
        <span>Dictation date</span>
        <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
      </label>

      <div className="parent-field">
        <span>Words from the word bank</span>
        {PATTERN_ORDER.map((pid) => {
          const pat = PATTERNS[pid];
          const bank = WORD_BANK.filter((w) => w.pattern === pid);
          return (
            <fieldset key={pid} className="parent-pattern" style={{ borderColor: pat.color }}>
              <legend>
                {pat.emoji} {pat.label}
              </legend>
              <div className="parent-checks">
                {bank.map((w) => (
                  <label key={w.id} className={draft.selected.includes(w.id) ? 'parent-check on' : 'parent-check'}>
                    <input type="checkbox" checked={draft.selected.includes(w.id)} onChange={() => toggle(w.id)} />
                    {w.word}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}
      </div>

      <label className="parent-field">
        <span>Other words (comma or space separated, lowercase letters only)</span>
        <input
          type="text"
          value={draft.custom}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="e.g. rain, boat"
          onChange={(e) => setDraft({ ...draft, custom: e.target.value })}
        />
      </label>
      {invalid.length > 0 && (
        <p className="parent-msg err">Only letters a–z, please. Check: {invalid.map((t) => `"${t}"`).join(', ')}</p>
      )}
      {customOnly.length > 0 && (
        <div className="parent-preview">
          <span className="parent-preview-title">How new words will be split into sounds (gold = tricky “heart” part):</span>
          {customOnly.map((w) => {
            const entry = resolveWord(w);
            return (
              <div key={w} className="parent-preview-row">
                <span className="parent-preview-word">{w}</span>
                {entry.pattern !== 'custom' && <span className="parent-note">(in word bank)</span>}
                <span className="parent-graphemes">
                  {entry.graphemes.map((g, i) => (
                    <span key={i} className={g.heart ? 'pg heart' : 'pg'}>
                      {g.g}
                    </span>
                  ))}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <p className="parent-note">
        {words.length} word{words.length === 1 ? '' : 's'}: {words.join(', ') || '—'}
      </p>
      <div className="parent-actions">
        <button className="parent-btn primary" disabled={!canSave} onClick={save}>
          Save list on this device
        </button>
        <button className="parent-btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

/* 3. Progress & mistakes -------------------------------------------- */

const STATUS_LABEL = { new: 'new', growing: 'growing', mastered: 'mastered ✓' } as const;

function gameName(id: string): string {
  if (id === 'book-buddy') return 'Book Buddy';
  if (id === 'word-town') return 'Word Town';
  return GAMES[id as GameId]?.title ?? LEGACY_GAME_NAMES[id] ?? id;
}

function fmtDate(ts: number): string {
  return ts ? new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '—';
}

function ProgressSection() {
  const state = useProgress();
  const { list } = useActiveList();
  const ids = Object.keys(state.words).sort((a, b) => {
    const ia = list.words.indexOf(a);
    const ib = list.words.indexOf(b);
    if (ia !== ib) return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib);
    return a.localeCompare(b);
  });

  return (
    <section className="parent-card">
      <h2>📈 Progress &amp; mistakes</h2>
      <p className="parent-note">
        A word is <strong>mastered</strong> after it is spelled correctly from memory (Feed Chompy!, Story Director, or Magic Frosting in Test mode) on 2 different
        days. A miss sends it back to box 1. Stars: {state.stars} · Garden friends: {state.critters.join(' ') || 'none yet'}
      </p>
      {ids.length === 0 ? (
        <p>No words played yet.</p>
      ) : (
        <div className="parent-table-wrap">
          <table className="parent-table">
            <thead>
              <tr>
                <th>Word</th>
                <th>Status</th>
                <th>Box</th>
                <th>Recall days</th>
                <th>Correct / tries</th>
                <th>Last seen</th>
                <th>Recent mistakes</th>
              </tr>
            </thead>
            <tbody>
              {ids.map((id) => (
                <ProgressRow key={id} id={id} p={state.words[id]} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ProgressRow({ id, p }: { id: string; p: WordProgress }) {
  const status = wordStatus(id);
  const days = new Set(p.recallDays).size;
  const mistakes = p.mistakes.slice(-3).reverse();
  return (
    <tr>
      <td className="parent-td-word">{resolveWord(id).word}</td>
      <td>
        <span className={`parent-status ${status}`}>{STATUS_LABEL[status]}</span>
      </td>
      <td>{p.box}</td>
      <td>{Math.min(days, 2)} / 2</td>
      <td>
        {p.correct} / {p.attempts}
      </td>
      <td>{fmtDate(p.lastSeenAt)}</td>
      <td>
        {mistakes.length === 0
          ? '—'
          : mistakes.map((m, i) => (
              <div key={i} className="parent-mistake">
                <code>{m.answer || '(blank)'}</code> · {gameName(m.game)} · {fmtDate(m.at)}
              </div>
            ))}
      </td>
    </tr>
  );
}

/* Play diary --------------------------------------------------------- */

const DIARY_DAYS = 14;

const minutes = (sec: number) => (sec < 570 ? Math.round(sec / 6) / 10 : Math.round(sec / 60));

function DiarySection() {
  const { diary, settings, town } = useProgress();
  const days = Array.from({ length: DIARY_DAYS }, (_, i) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - (DIARY_DAYS - 1 - i));
    const date = localDate(d.getTime());
    return { date, day: d.getDate(), sec: diary.filter((e) => e.date === date).reduce((n, e) => n + e.sec, 0) };
  });
  const most = Math.max(1, ...days.map((d) => d.sec));
  const games = [...new Set(diary.map((e) => e.activity))]
    .map((id) => {
      const visits = diary.filter((e) => e.activity === id);
      return {
        id,
        times: visits.length,
        average: visits.reduce((n, e) => n + e.sec, 0) / visits.length,
        left: visits.filter((e) => !e.finished).length,
      };
    })
    .sort((a, b) => b.times - a.times);
  const worst = games.filter((g) => g.left > 0).sort((a, b) => b.left - a.left || b.left / b.times - a.left / a.times)[0];

  const townDays = days
    .map((d) => {
      const t = town.days.find((x) => x.date === d.date);
      return { date: d.date, sec: t?.sec ?? 0, words: t?.words ?? 0, gold: t?.gold ?? 0 };
    })
    .filter((d) => d.sec > 0 || d.words > 0)
    .reverse();

  return (
    <section className="parent-card">
      <h2>⏱️ Play diary</h2>
      <label className="parent-field">
        <span>Word Town time per day (then the sun sets and the critters go to sleep)</span>
        <select value={settings.townMinutes} onChange={(e) => updateSettings({ townMinutes: Number(e.target.value) })}>
          {TOWN_MINUTES.map((m) => (
            <option key={m} value={m}>
              {m ? `${m} minutes` : 'No limit'}
            </option>
          ))}
        </select>
      </label>
      {townDays.length > 0 && (
        <>
          <p className="parent-note">Word Town: is she spelling, or only building? About 10 words in 15 minutes is good.</p>
          <div className="parent-table-wrap">
            <table className="parent-table town-table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Minutes</th>
                  <th>Words</th>
                  <th>Turned gold</th>
                </tr>
              </thead>
              <tbody>
                {townDays.map((d) => (
                  <tr key={d.date}>
                    <td>{d.date.slice(5).replace('-', '/')}</td>
                    <td>{minutes(d.sec)}</td>
                    <td>{d.words}</td>
                    <td>{d.gold}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {diary.length === 0 ? (
        <p>Nothing yet. Visits to games and Word Town show up here.</p>
      ) : (
        <>
          <p>
            <strong>
              {worst ? `Most often left early: ${gameName(worst.id)} (${worst.left} of ${worst.times} times).` : 'Nothing has been left early.'}
            </strong>
          </p>
          <p className="parent-note">Minutes played each day, last {DIARY_DAYS} days</p>
          <ol className="diary-bars">
            {days.map((d) => (
              <li key={d.date} title={`${d.date}: ${minutes(d.sec)} min`} aria-label={`${d.date}: ${minutes(d.sec)} minutes`}>
                <span className="diary-value">{d.sec > 0 ? Math.max(1, Math.round(d.sec / 60)) : ''}</span>
                <span className="diary-bar" style={{ height: `${(d.sec / most) * 80}px` }} />
                <span className="diary-day">{d.day}</span>
              </li>
            ))}
          </ol>
          <div className="parent-table-wrap">
            <table className="parent-table diary-table">
              <thead>
                <tr>
                  <th>Game</th>
                  <th>Times played</th>
                  <th>Average minutes</th>
                  <th>Left before the end</th>
                </tr>
              </thead>
              <tbody>
                {games.map((g) => (
                  <tr key={g.id}>
                    <td>{gameName(g.id)}</td>
                    <td>{g.times}</td>
                    <td>{minutes(g.average)}</td>
                    <td>{g.id === 'word-town' ? '—' : g.left}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="parent-note">Only time on screen counts. Kept on this device and never sent anywhere.</p>
        </>
      )}
    </section>
  );
}

/* 4. Backup ---------------------------------------------------------- */

function BackupSection() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const download = () => {
    const blob = new Blob([exportBackup()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `happy-spelling-backup-${localDate()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg({ ok: true, text: 'Backup downloaded.' });
  };

  const restore = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const ok = importBackup(await file.text());
      setMsg(ok ? { ok: true, text: 'Backup restored.' } : { ok: false, text: 'That file is not a valid backup.' });
    } catch {
      setMsg({ ok: false, text: 'Could not read that file.' });
    }
  };

  const goBack = () => {
    if (!window.confirm('Go back to the copy from before the block update? Everything saved since then is replaced: blocks, new things, stars and words. Download a backup first if you are not sure.')) return;
    const ok = restoreCopyBeforeV7();
    setMsg(ok ? { ok: true, text: 'The copy from before the update is back.' } : { ok: false, text: 'The copy could not be read.' });
  };

  const reset = () => {
    if (window.confirm('Reset all progress, stars, garden, Word Town and waiting treats? The name, keyboard and word list are kept. This cannot be undone.')) {
      resetProgress();
      setMsg({ ok: true, text: 'Progress reset.' });
    }
  };

  return (
    <section className="parent-card">
      <h2>💾 Backup</h2>
      <p className="parent-note">
        Safari may clear website data that has not been used for a while. Download a backup now and then (or add the app to
        the Home Screen).
      </p>
      <div className="parent-actions">
        <button className="parent-btn primary" onClick={download}>
          Download backup
        </button>
        <button className="parent-btn" onClick={() => fileRef.current?.click()}>
          Restore backup…
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => void restore(e)} />
        {hasCopyBeforeV7() && (
          <button className="parent-btn" onClick={goBack}>
            Go back to the copy from before the update…
          </button>
        )}
        <button className="parent-btn danger" onClick={reset}>
          Reset progress
        </button>
      </div>
      {msg && <p className={msg.ok ? 'parent-msg ok' : 'parent-msg err'}>{msg.text}</p>}
    </section>
  );
}
