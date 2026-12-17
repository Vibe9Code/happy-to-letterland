import type { CSSProperties } from 'react';

/** Bright block colours, same family as the Numberblocks logo. */
export const BLOCK_COLORS = ['#e2363c', '#ff8a1f', '#ffc928', '#22b35a', '#2f8cff', '#8a4dff', '#ff5fae'];

/** Big bouncing letter-block logo, e.g. "Happy Spelling". Spaces become small gaps. */
export function BlockLogo({ text }: { text: string }) {
  const words = text.split(' ');
  let n = 0;
  return (
    <div className="block-logo" aria-label={text} role="img">
      {words.map((w, wi) => (
        <span className="logo-word" key={wi}>
          {w.split('').map((ch, i) => {
            const idx = n++;
            return (
              <span
                key={i}
                className="logo-letter"
                aria-hidden
                style={{ '--c': BLOCK_COLORS[idx % BLOCK_COLORS.length], animationDelay: `${idx * 0.18}s` } as CSSProperties}
              >
                {ch}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
}

/** Fixed sky backdrop: sun + drifting clouds (behind every screen). */
export function SkyBackdrop() {
  return (
    <div className="sky" aria-hidden>
      <div className="sun" />
      <div className="cloud cloud-a" />
      <div className="cloud cloud-b" />
      <div className="cloud cloud-c" />
    </div>
  );
}
