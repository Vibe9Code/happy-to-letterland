import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties, type PointerEvent } from 'react';
import { PATTERN_ORDER, PATTERNS } from '../data/patterns';
import { WORD_BANK, WORDS_BY_ID } from '../data/words';
import { stopSpeech } from '../engine/audio';
import { resolveWord } from '../engine/chunker';
import { useActiveList } from '../engine/lists';
import {
  exportBackup,
  importBackup,
  localDate,
  resetProgress,
  setListOverride,
  updateSettings,
  useProgress,
  wordStatus,
  type WordProgress,
} from '../engine/progress';
import { GAMES, type GameId } from '../games/registry';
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
    <div className="parent-gate">
      <button className="icon-btn parent-gate-home" aria-label="Back to home" onClick={onExit}>
        🏠
      </button>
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
      >
        <span className="parent-hold-fill" aria-hidden />
        <span className="parent-hold-label">{holding ? 'Keep holding…' : 'Press and hold'}</span>
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Parent area                                                         */
/* ------------------------------------------------------------------ */

function ParentArea({ onExit }: { onExit: () => void }) {
  return (
    <div className="parent">
      <header className="parent-header">
        <button className="parent-back" onClick={onExit}>
          ← Back to the game
        </button>
        <h1>Grown-ups</h1>
      </header>
      <SettingsSection />
      <ListSection />
      <ProgressSection />
      <BackupSection />
      <p className="parent-foot">All progress is stored only on this device. Nothing is sent anywhere.</p>
    </div>
  );
}

/* 1. Name + keyboard ------------------------------------------------ */

function SettingsSection() {
  const { settings } = useProgress();
  return (
    <section className="parent-card">
      <h2>Child</h2>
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
      <h2>This week's words</h2>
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
  return GAMES[id as GameId]?.title ?? id;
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
      <h2>Progress &amp; mistakes</h2>
      <p className="parent-note">
        A word is <strong>mastered</strong> after it is spelled correctly from memory (Spell It or Pencil Test) on 2 different
        days. A miss sends it back to box 1. Seeds: {state.seeds} · Garden friends: {state.critters.join(' ') || 'none yet'}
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

  const reset = () => {
    if (window.confirm('Reset all progress, seeds and garden? The name, keyboard and word list are kept. This cannot be undone.')) {
      resetProgress();
      setMsg({ ok: true, text: 'Progress reset.' });
    }
  };

  return (
    <section className="parent-card">
      <h2>Backup</h2>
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
        <button className="parent-btn danger" onClick={reset}>
          Reset progress
        </button>
      </div>
      {msg && <p className={msg.ok ? 'parent-msg ok' : 'parent-msg err'}>{msg.text}</p>}
    </section>
  );
}
