# Happy Spelling — Plan v6 (Word Town 3D + longer, happier play)

> **Why v6:** the games work, but play stops after about 5 minutes. A review found the app is *built* to stop there: Star Quest is ~4–5 minutes and ends on a lone "Home" button, words repeat (6–9 different words in 16 rounds a day, from a 360-word bank), the hardest game is always last, a wrong answer locks the keyboard for 9–11 s, and stars build nothing (garden friends run out at 100 ⭐).
>
> **Goal:** 10–12 happy minutes, or two 5-minute goes a day. Not longer: spelling sticks better in spread-out practice.

Everything stays on the device. No names, emails or photos in the repo. All existing saved progress must keep working (`version: 1`, new fields filled in by `normalizeState`).

---

## 1. Quick fixes

### 1.1 Word variety — `src/engine/scheduler.ts`
- Homework share of a game: 40% (`ceil(n * 0.4)`), or 50% when the list has more than 6 words.
- A word already seen **today** (`localDate(lastSeenAt)`) gets a big penalty in both pools, so unseen words come first. Missed words still come back, but at most **one** missed-today word per game.
- Urgent mode (spelling test in ≤ 3 days): every unmastered homework word first, no repeats inside a game; fill leftover rounds from extras instead of repeating homework.
- Never repeat a word inside one game unless homework + extras together are smaller than `n`.
- **Check:** simulate 14 days × 3 games (5 + 6 + 5 rounds), 5-word list, 60% right: average ≥ 12 different words a day, and every homework word seen at least every 2 days.

### 1.2 Star Quest — `meta.ts`, `QuestRunner.tsx`, `Home.tsx`, `progress.ts`
- New order: **builder → Feed Chompy → funny finale**. `questSequence(date, run = 0)`: `d = day + run * 3`; builder = `d % 2 ? sentence-bridge : cube-word`; finale = `[impostor-smash, silly-true, sentence-police, story-director][(d + floor(d / 4)) % 4]`. That gives 8 different quests, and a second quest on one day is a different one.
- **Save her place:** `quest: { date, run, index, totals, outcome, done }` in `AppState`. Coming back the same day resumes at the first unfinished game. A new day starts fresh. The Home card shows filled stars and "2 of 3 done — keep going!"; after finishing, "Quest done! ⭐ Play another".
- **"One more?"** on the quest's final card: two picture cards for surprise games not yet played in this quest, a Word Town card, and a small Home button. A bonus game ends on the same choice (with fresh games). After 3 bonus games the friend says it is a great time for a break: only Word Town and Home are offered.
- Remove the "about 5 minutes" text.
- `RewardScreen` after any single game also gets a "🏙️ My Town" button.

### 1.3 Shorter wait after a mistake — `FeedChompy.tsx`, `StoryDirector.tsx`
- Sneeze 0.7 s, then the peek card appears **at the same time** as the spoken coaching (not after it). It covers when the coaching has finished *and* 3 s have passed.
- An "I'm ready! ▶" button appears after 1.5 s and covers it straight away. So: about 2 s if she is keen, about 4–6 s if she waits.

### 1.4 Bugs
1. **An earned treat vanishes at midnight.** On day roll-over (both `refreshDayIfNeeded` and loading), if the goal is on, reached and not claimed, push `{ date, treat }` to `owedTreats` (max 7). `TreatJar` shows "🍬 1 candy is waiting for you!" with the same PIN-gated "Treat given ✓", oldest first, above today's jar.
2. **Home says "Next friend in 1 ⭐" forever** after all friends are found → "You found every friend! 🎉".
3. **Sentence Police wording:** a sneaky capital is about the *sentence*: "No capital letters in the middle of a sentence!".
4. **Sentence Police cuts off its last explanation:** on the final fix, let the explanation finish, then read the clean sentence (`speakThen`). "Next" may appear straight away.

---

## 2. Word Town 3D

**One idea: whatever she spells comes alive in her own cube town.** Spelling *is* how she builds. It must look and feel original: our own cube models, friends (Biscuit, Pepper, Mochi, Pip) and names.

### 2.1 Play loop
1. She opens her town: grass board, everything she made before is there, moving a little.
2. **✨ Make a wish** → three wish clouds, each a picture + the spoken word. At least one is a homework word; words she does not have in town come first. The word is never shown in writing.
3. She taps one and spells it from memory on `LetterPad` (the length is never revealed). First try is recorded as `kind: 'recall'`, `game: 'word-town'`; later tries as `'practice'`.
   - Right → the letters fly together, the thing pops alive with a burst.
   - Wrong → `coachFor` line + peek card as in 1.3, try again; after 3 misses, copy mode. **She always gets her thing in the end.**
4. It hovers, glowing tiles show free spots, she taps a tile and it lands with a bounce. Its word is said once more.
5. Every 3 words: `awardStars(1–3, 'word-town')` with a small toast, not a full-screen card. She stays in her town.

### 2.2 What each word becomes — `src/data/town.ts`
- **Hand-made cube models (≥ 45)** from a compact list of coloured boxes. Must be recognisable at a glance and mostly Level 1. Aim for: bird, swan, owl, cow, horse, snake, mouse, turtle, butterfly, monkey, donkey, worm, wasp, crew/boat, goldfish, bookworm, mermaid; house, church, school, lighthouse, station, farm, igloo, mansion, gate, wall; car, bike, rocket (launch), train; cloud, flower, fern, corn, garden, field, storm; cake, bread, popcorn, strawberry, straw; ball, bell (bluebell), broom, stool, trombone, mailbox, trophy, gold, key, cube, bone, astronaut, king-size chalk.
- **Picture toys:** any other concrete word → a cube with its emoji on the sides, googly eyes and little feet.
- **Builder pieces** for words with no picture of their own (who, because, could, very, was…): road, path, fence, tree, bush, lamp, bench, pond, bridge, flag.
- Each entry has a `kind` that sets how it moves: `animal` hops and looks around, `flyer` hovers and flaps, `vehicle` wiggles its wheels, `plant` sways, `building`/`thing` stays still. Tapping plays a bigger trick and says the word.
- A word she has **learned** (`isMastered`) gets a gold base and a sparkle.

### 2.3 Things to do in the town
- **Tap** a thing → trick + the word. A small bar offers **Move**, **Turn**, **Put away**.
- **🧸 Toybox:** things put away; tap to place again. Nothing is ever lost.
- **🎁 Gifts:** every finished game (anywhere in the app, each quest game too) adds one gift (max 20 waiting). Opening one gives a surprise builder piece to place. This makes all other games feed the town.
- **The land grows:** 8×8 → 10×10 at 15 things → 12×12 at 40, with a little ceremony.
- **Secret friends (≥ 8 pairs):** two things side by side set off a silly surprise once per visit (e.g. monkey + broom = he sweeps; cow + cloud = it rains milk; snake + trombone = snake dance). Never announced in advance, but "🔎 2 of 8 secrets found" is shown.

### 2.4 Technical
- `src/screens/WordTown.tsx` (+ `.css`) at route `#/town`, lazy-loaded in the existing Three.js chunk; `src/three/townModels.ts` for building meshes.
- One merged mesh per model with vertex colours; geometry cached per model and marked shared so `disposeObject` skips it. One shared material. Target: 100 things at a smooth frame rate, no WebGL context leaks.
- `stage.onTap` also receives the hit point (`THREE.Vector3 | null`) so tiles can be tapped. Existing games must keep working.
- State: `town: { items: { uid, id, x, z, rot }[], toybox: { uid, id }[], gifts, secrets: string[], spelled }` in `AppState`; validated in `normalizeState` (drop unknown ids, off-board or overlapping things → toybox); included in backup; cleared by "Reset all progress".
- No WebGL → a flat grid of emoji tiles with the same rules.
- No native `<input>`. Everything fits 375×667 with the full `LetterPad` visible, no sideways scrolling. Galaxy mode gives a night town.
- Home: a large Word Town card directly under Star Quest, showing "12 things · 2 🎁".

---

## 3. Play diary (grown-ups only)
- `diary: { id, date, activity, sec, finished }[]` (last 300) in `AppState`. Logged for single games, each quest game and Word Town. Counts only time on screen (pauses when hidden), ignores visits under 5 s, and is saved when the page is hidden as well as when leaving.
- Grown-ups page, "⏱️ Play diary": minutes per day for the last 14 days as simple bars, and per game: times played, average minutes, times left before the end. One line on top: "Most often left early: …".
- Stays on the device, never sent anywhere.

---

## 4. Done when
1. `bunx tsc -p tsconfig.app.json --noEmit`, `bunx oxlint src` (no new warnings) and `bun run build` pass; Three.js stays in its own lazy chunk; no `__stage` in `dist`.
2. The word-variety check in 1.1 passes.
3. Played through at 375×667, 393×852, 768×1024 and 1024×768: Word Town (wish → spell right / wrong → place → move → put away → gift → reload keeps everything), the quest with resume and "One more?", and all nine older games. No overflow, no errors.
4. Old saved progress loads with nothing lost.
5. No personal data in tracked files.

---

## 5. Implementation status

All of sections 1–3 is built.

**Shipped**
- **1.1** `pickWords` / `pickMixed`: homework 40% (50% for long lists), words seen today come last, at most one missed-today word per game, no repeats inside a game.
- **1.2** New quest order, saved and resumable quest, "One more?" (break after 3), "My Town" on result cards, "about 5 minutes" removed.
- **1.3** `games/peek.ts`, used by Feed Chompy, Story Director and Word Town.
- **1.4** Owed treats, "You found every friend!", Sentence Police wording and last explanation.
- **2** Word Town at `#/town`: 58 cube models, picture toys, 10 builder pieces, toybox, presents, growing land, 13 secret pairs, night town, flat grid without WebGL.
- **3** Play diary, logged for single games, quest games and Word Town.

**Checked** (headless Chromium, software WebGL, faked speech)
- Word variety, 60 two-week runs: 13.6 different words a day on average (worst day 12); every homework word seen every day.
- Wait after a wrong answer: about 2.5–3 s with "I'm ready!", 6–9 s when waiting (was 9–11 s).
- Word Town, the quest and all nine older games played through; old saved data loads unchanged.

**Deviations**
- Waiting can take longer than the 4–6 s in 1.3: the card stays until the spoken tip ends, and some tips are long.
- In Story Director and Word Town the peek card lies over the resting keyboard, so nothing moves on a small phone.
- `town` has one extra field, `clean` (first-try words since the last stars).
- Models use one plain and one glowing material (lit windows at night) rather than a single one; picture toys also need their emoji textures.
- A cube Biscuit strolls around the town.
- The `train` model appears only if a grown-up adds "train" to the list (it is not in the bank).
- Book Buddy also gives a present. Word Town visits always count as finished.
- An owed treat stays even if the daily goal is later turned off; "Reset all progress" clears it.

**Not tested:** a real iPhone or iPad (touch feel, frame rate with 100 things, real voices).

