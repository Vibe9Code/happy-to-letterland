import { useCallback, useEffect, useState } from 'react';
import { sfx } from '../engine/audio';
import './PinModal.css';

interface Props {
  /** 'verify' checks an existing 4-digit PIN; 'create' sets a new 4-digit PIN with confirmation. */
  mode: 'verify' | 'create';
  /** Current 4-digit PIN (required for 'verify') */
  expectedPin?: string;
  /** Heading shown above the keypad */
  title?: string;
  /** Short helper text under the heading */
  subtitle?: string;
  /** Called with the verified or newly created 4-digit PIN */
  onSuccess: (pin: string) => void;
  onCancel: () => void;
}

interface RecoverySum {
  prompt: string;
  answer: string;
}

function makeRecoverySum(): RecoverySum {
  const a = 6 + Math.floor(Math.random() * 4); // 6..9
  const b = 6 + Math.floor(Math.random() * 4); // 6..9
  const c = 11 + Math.floor(Math.random() * 19); // 11..29
  return { prompt: `${a} × ${b} + ${c}`, answer: String(a * b + c) };
}

type Stage = 'verify' | 'create-first' | 'create-confirm' | 'recover';

/**
 * Child-proof 4-digit PIN dialog for grown-ups (custom numeric keypad — no iOS zoom or native input needed).
 * Includes a grown-up arithmetic recovery option in case the PIN is forgotten.
 */
export function PinModal({ mode, expectedPin = '', title, subtitle, onSuccess, onCancel }: Props) {
  const [stage, setStage] = useState<Stage>(mode === 'create' ? 'create-first' : 'verify');
  const [digits, setDigits] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [sum, setSum] = useState<RecoverySum>(() => makeRecoverySum());

  const fail = useCallback((msg: string) => {
    sfx('wrong');
    setError(msg);
    setDigits('');
    setShake(true);
    window.setTimeout(() => setShake(false), 420);
  }, []);

  const submitRecovery = useCallback(
    (val: string) => {
      if (val === sum.answer) {
        sfx('correct');
        setDigits('');
        setError('');
        setStage('create-first');
      } else {
        setSum(makeRecoverySum());
        fail('Not quite — try this one.');
      }
    },
    [sum.answer, fail],
  );

  const press = useCallback(
    (d: string) => {
      sfx('tap');
      setError('');
      if (stage === 'recover') {
        setDigits((prev) => (prev.length >= 3 ? prev : prev + d));
        return;
      }
      const next = (digits + d).slice(0, 4);
      setDigits(next);
      if (next.length < 4) return;

      if (stage === 'verify') {
        if (next === expectedPin) {
          sfx('correct');
          onSuccess(next);
        } else {
          window.setTimeout(() => fail('Wrong PIN — try again.'), 140);
        }
      } else if (stage === 'create-first') {
        window.setTimeout(() => {
          setFirstPin(next);
          setDigits('');
          setStage('create-confirm');
        }, 120);
      } else if (stage === 'create-confirm') {
        if (next === firstPin) {
          sfx('correct');
          onSuccess(next);
        } else {
          window.setTimeout(() => {
            setFirstPin('');
            setStage('create-first');
            fail('PINs did not match — choose again.');
          }, 140);
        }
      }
    },
    [stage, digits, expectedPin, firstPin, onSuccess, fail],
  );

  const backspace = useCallback(() => {
    sfx('tap');
    setError('');
    setDigits((prev) => prev.slice(0, -1));
  }, []);

  // Physical keyboard support (desktop/iPad keyboard)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        press(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      } else if (e.key === 'Enter' && stage === 'recover' && digits.length > 0) {
        e.preventDefault();
        submitRecovery(digits);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press, backspace, onCancel, stage, digits, submitRecovery]);

  let heading = title ?? (mode === 'create' ? 'Set grown-up PIN' : 'Grown-up PIN');
  let sub = subtitle ?? 'Enter your 4-digit PIN.';
  if (stage === 'create-first') {
    heading = title ?? 'Choose a 4-digit PIN';
    sub = subtitle ?? 'Only grown-ups can change the treat goal or mark a treat given.';
  } else if (stage === 'create-confirm') {
    heading = 'Confirm your PIN';
    sub = 'Enter the same 4 digits once more.';
  } else if (stage === 'recover') {
    heading = 'Reset grown-up PIN';
    sub = `Solve to choose a new PIN: ${sum.prompt} = ?`;
  }

  return (
    <div className="overlay is-open pin-overlay" role="dialog" aria-modal="true" aria-labelledby="pin-title">
      <div className={`overlay-card pin-card${shake ? ' anim-wobble' : ''}`}>
        <div className="pin-lock" aria-hidden>
          {stage === 'recover' ? '🧮' : '🔐'}
        </div>
        <h2 id="pin-title">{heading}</h2>
        <p className="overlay-sub pin-sub">{sub}</p>

        {stage === 'recover' ? (
          <div className="pin-sum-box" aria-live="polite">
            <span className="pin-sum-eq">{sum.prompt} =</span>
            <span className="pin-sum-val">{digits || '?'}</span>
          </div>
        ) : (
          <div className="pin-dots" aria-label={`${digits.length} of 4 digits entered`}>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={i < digits.length ? 'pin-dot filled' : 'pin-dot'} />
            ))}
          </div>
        )}

        {error && (
          <p className="pin-error" role="alert">
            {error}
          </p>
        )}

        <div className="pin-pad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button key={n} type="button" className="pin-key" onClick={() => press(n)}>
              {n}
            </button>
          ))}
          {stage === 'recover' ? (
            <button
              type="button"
              className="pin-key pin-ok"
              disabled={digits.length === 0}
              onClick={() => submitRecovery(digits)}
              aria-label="Check answer"
            >
              ✓
            </button>
          ) : (
            <button type="button" className="pin-key pin-cancel" onClick={onCancel}>
              Cancel
            </button>
          )}
          <button type="button" className="pin-key" onClick={() => press('0')}>
            0
          </button>
          <button type="button" className="pin-key pin-back" onClick={backspace} aria-label="Delete digit">
            ⌫
          </button>
        </div>

        <div className="pin-footer">
          {stage === 'verify' && (
            <button
              type="button"
              className="pin-link"
              onClick={() => {
                setSum(makeRecoverySum());
                setDigits('');
                setError('');
                setStage('recover');
              }}
            >
              Forgot PIN?
            </button>
          )}
          {stage === 'recover' && (
            <button type="button" className="pin-link" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
