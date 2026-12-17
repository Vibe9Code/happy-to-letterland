# Happy to Letterland — Plan v3

> v3 folds in the review in [PLAN_REVIEW.md](PLAN_REVIEW.md) of the v2 plan (by Carbon), which built on v1 (by 4Neon).
> **Goal:** A static GitHub Pages web game that helps a 6-year-old **spell PhonicsPlus / Letterland words from memory**. This targets the teacher's complaint that she "can't really write or remember the words".

---

## 1. Diagnosis (from the class dictation photo)

| Target | Written | Pattern |
|---|---|---|
| new | `nt`? (unclear) | `ew` team not used |
| fall | `fol` | heard the /l/; wrote `o` for the `a`, and one `l` instead of `ll` |
| child | `chi?ld` (extra letter) | knows long /aɪ/ "needs more", picked the wrong extra letter |
| head | `hed` | `ea` reduced to `e` |
| coin | `con` | `oi` reduced to `o` |

**Core gap:** she writes **one letter per sound**. She splits words into sounds well, but doesn't yet know that *one sound can need 2–3 letters*.
**Main teaching idea:** *"One sound, two letters"*. Each pattern's tricky letters are its **heart part** (shown in gold with a ♥).

## 2. Design principles
1. **Recall over recognition.** The only thing that counts toward mastery is spelling the word **unaided, on the full a–z keyboard or on paper**.
2. **Never show misspelled words.** Distractors are chunks (`o` vs `oi`) or real words. When she makes a mistake, show the correct word and remove hers.
3. **Mastery means 2 correct unaided spellings on 2 different days.** A wrong recall resets this and sends the word back to Leitner box 1.
4. **Plan around the dictation date.** Words not yet mastered get priority as the test approaches.
5. **Use the school's stories.** Rule texts are short and plain so they don't clash with the stories her teacher uses.
6. **Privacy.** The child's name is typed on the device and stored only in `localStorage`. Nothing personal goes in the repo.
7. **One reward currency** (stars ⭐, 1–3 per game, as in the Numberblocks game) and **one collection** (the Garden).
8. **Same family look as Numberblocks Play Lab**: sky backdrop, top bar with star counter, block-letter logo, chunky tiles, and the shared friends Biscuit, Pepper, Mochi and Pip.

## 3. Games

| # | Game | Skill | Phase |
|---|---|---|---|
| 1 | **Missing Letters**: `c _ n` → choose from 3: `oi` / `o` / `oy`. One question only; a short hint after a wrong try | Recall the heart part | 1 |
| 2 | **Word Builder**: hear the word, tap letter blocks in order; heart letters are one gold block (`oi`), plus one "usual mistake" block (`o`); one box per letter | Sounds → letters, letter count | 1 |
| 3 | **Spell It** (Potion Chef): hear the word and sentence, then spell it on the **full a–z pad**; coaching matched to her specific errors | **Unaided recall** (counts toward mastery) | 1 |
| 4 | **Write It** (Pip): write with a finger on 4-line paper on screen. Practice: Look → Trace → Write → Check. Test: dictation → Write → Check; the correct word appears under her writing and she taps Same / Not yet | **Handwritten recall** (Test mode counts toward mastery) | 1 |
| 5 | Bubble Pop: fast listening game, **real-word distractors only** | Listening | 1.5 |
| 6 | Memory Pairs / Basket Sorter: word families and where letters go (`oi`/`oy`) | Patterns | 1.5 |

**Daily Star Quest (~5 min):** Missing Letters → Word Builder → **Spell It** (always last: recall of each due word).

**Word families:** each game mixes the homework words (~60%) with more words of the same pattern from the bank (~40%), e.g. coin → oil, boil, soil, join, point, foil, coil, spoil, noise, toilet. Within 3 days of the dictation only homework words are used. Grown-ups can switch to "Homework only".

> v3.1 change log (user feedback): Sound Train replaced by Word Builder (its purpose was unclear); Missing Chunk simplified into Missing Letters (no ladder mode, 3 choices); Pencil Test replaced by on-screen Write It; woman's voice by default with a voice picker; word bank grown from 28 to 53 words.

## 4. Phase 1 scope (this build)
- Vite + React + TypeScript (plain CSS), Andika font (single-story `a`/`g`), deployed to GitHub Pages by GitHub Actions.
- **Word bank** of 53 words (9–12 per family) in 5 patterns: `ew`, `all`, `ild/ind`, short `ea`, `oi`.
- **Weekly list** loaded from `public/lists/current.json` (`title`, `dictationDate`, `words`). The parent screen can override it on the device. Words not in the bank are split into letter groups automatically.
- **Progress engine:** Leitner boxes 1–5 (0/1/3/7/14 days), dates of correct recalls, mistake log, stars, garden.
- **Screens:** Home (Star Quest, games, Garden, this week's words + "more words like these", countdown to dictation), Garden, Parent area behind a 2-second hold gate (name, keyboard layout, voice, word mix, weekly words and date, mistake log, backup and restore).
- **Audio:** `speechSynthesis` with a woman's English voice (en-GB preferred, picker in the parent area), unlocked on the first tap; sound effects from the Web Audio API; optional sound clips in `public/audio/sounds/<key>.mp3` (the parent can record these later).

## 5. Later phases
- **1.5:** Bubble Pop, Memory Pairs/Basket Sorter, Workbook Buddy timer.
- **2:** parent voice recorder, printable worksheets (single-line and 4-line), better auto-chunker.
- **3:** PWA offline mode, letter-formation (stroke order) guides, worlds following the PhonicsPlus book's units.

## 6. Code layout
```
src/
  types.ts                 WordEntry, Grapheme, Pattern, GameProps
  data/patterns.ts         5 patterns: rule text, coaching, chunk distractors
  data/words.ts            word bank (53 words) + familyOf()
  engine/audio.ts          speak(), sfx, unlock
  engine/progress.ts       localStorage store, recordResult, mastery, stars
  engine/scheduler.ts      pickWords(): due + dictation-date priority
  engine/chunker.ts        autoChunk() for custom words
  engine/lists.ts          load weekly list
  components/              GameShell, LetterPad, HeartWord, WritePad, RewardScreen
  games/                   MissingChunk (Missing Letters), WordBuilder, SpellIt, WriteIt + registry
  screens/                 Home, QuestRunner, Garden, Parent
```

## 7. Verification
- `bun run build` passes; the site works under `/happy-to-letterland/`.
- On an iPad: no native `<input>` appears during games; audio plays after the first tap.
- Mastery: one correct Spell It answer does **not** count as mastered. Correct answers on 2 different days do. A wrong answer resets it.
- **Real outcome measure:** her school dictation scores, and spelling the 5 words correctly on paper one week later.
