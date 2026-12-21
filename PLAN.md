# Happy Spelling — Plan v5 (Sentence & Story Playground + Everyday Writing Words)

> **Context:** v4 shipped the 310-word *Phonics Decoded 6 & 7* bank and 6 word-level games (`Cube Word 3D`, `Impostor Smash 3D`, `Feed Chompy!`, `Silly or True?`, `Magic Frosting`, `Missing Letters`) plus `Book Buddy` and Galaxy mode.
>
> **Why v5:** A review of 15 pages from her **third workbook (*Phonics Land Sentence & Story Writing*, pp. 12–84)** showed that while her reading, subject–predicate matching (10/10) and 3-part story ordering (9/9) are strong, **all 15 writing pages were left incomplete after Question #1**, and her handwritten sentences show five specific gaps that single-word games cannot fix on their own.

---

## 1. Diagnostic Findings from the Sentence & Story Workbook (pp. 12–84)

1. **Flipped Capital-Letter Habit:**
   - Drops capitals at the **start of a sentence or proper name** (e.g. lowercase `i` in *"in the morning it was windy."*, lowercase first letter on names and even her own name when stored on device).
   - Inserts **random capitals in the middle of words or sentences** (e.g. *"FRodd Is a frog."*, *"is big and Strong."*, *"It Is coming"*, *"toms SWIMS"*).
2. **Missing Finger Spaces & End Punctuation (`.` vs `?`):**
   - Glues words together without spaces (*"A sleepycat"*, *"cutsit."*, *"trafficjam"*).
   - Drops full stops on telling sentences, or forgets to pair WH-question words (`Who, Why, When, Where, How`) with a `?` question mark.
3. **Working-Memory Word Drops in Longer Sentences:**
   - When building multi-clause sentences with **`because`**, **`so`**, and **`if`**, concentrating on handwriting causes her to drop words mid-sentence (e.g. writing *"The grass is very so grandpa cuts it."* — omitting *"long"* after *"very"*).
4. **Blank-Page Freeze After Item #1:**
   - On every open-ended page (`because`, `so`, `if`, `WH-questions`, `3-part stories`, `Weather Diary`), she completes the teacher-guided first item and leaves items 2–4 blank because **inventing an idea + holding 8 words in memory + spelling + handwriting** simultaneously is overwhelming.
5. **50 Everyday Writing Words Missing from `src/data/words.ts`:**
   - High-frequency writing words she uses (and misspells, such as `school → sdool`, `grass → grss/griss`, `black → blcck`, `pal → poy`, `coming → comino`) are not yet in the word bank.

---

## 2. Word Bank Expansion (`src/types.ts`, `src/data/patterns.ts`, `src/data/words.ts`)

Keep every existing `PatternId` and word id intact so saved `localStorage` progress stays 100% compatible. Add two new `PatternId`s and **~50 everyday writing words** (bringing the bank to ~360+ words across Levels 1–3):

1. **`wh` — Question & Pointer Words (`PatternId: 'wh'`)**
   - Words: `who` (`*wh=h *o=oo`), `why` (`*wh *y=eye`), `when` (`*wh e n`), `where` (`*wh *ere=air`), `what` (`*wh *a=o t`), `how` (`h *ow`), `there` (`th *ere=air`), `their` (`th *eir=air`), `they` (`th *ey=ay`), `were` (`w *ere=er`).
   - Rule / coaching: highlights `wh` for question words (`who` uses `w-h-o`, `how` starts with `h-o-w`).

2. **`sight` — Everyday Writing Tricky Words (`PatternId: 'sight'`) + Existing Pattern Placements**
   - **Tricky / Sight (`sight`):**
     - `school` (`s *ch=k oo l`, Level 1 — explicit coaching for `sdool`, `sclool`, `scool`: *"After s, c and h team up to say /k/ in school: s, c, h, o, o, l."*)
     - `because` (`be c *au se`, Level 2 — *"Big Elephants Can Always Understand Small Elephants: b-e-c-a-u-s-e!"*)
     - `friend` (`fr *ie=e nd`, Level 2 — *"i before e in friend: f, r, i, e, n, d."*)
     - `come` (`c *o=u m ^e`, Level 1), `coming` (`c *o=u m ing`, Level 2 — coaching drop-the-`e`: *"Drop the quiet e before ing: c, o, m, i, n, g."*)
     - `very` (`v *e r *y=ee`, Level 1), `many` (`m *a=e n *y=ee`, Level 1), `into` (`in t *o=oo`, Level 1), `under` (`un d *er`, Level 1), `together` (`to g e th *er`, Level 2)
   - **Placed into Existing Phonics Patterns (with error-matched coaching):**
     - Short/blend & suffix words: `grass` (coaching `grss`/`griss`: *"Don't forget a after gr, and double s: g, r, a, s, s."*), `black` (coaching `blcck`/`block`), `strong`, `pal` (coaching `poy`/`pol`), `barked`, `filled`, `letter`, `carrot`, `traffic`, `happy`, `angry`, `sleepy`, `windy`, `sunny`, `rainy`, `snowy`, `trophy`, `cheerful`, `asleep`, `scared`, `wrote`, `fireplace`, `envelope`, `mailbox`, `horseback`, `afternoon`, `evening`, `mother`, `father`, `grandpa`.

3. **Capital-Letter Guard in `WritePad.tsx`:**
   - Ensure the *Little-Letter Bird* check only warns about tall starting letters when `entry.word[0]` is lowercase (`a–z`), so capitalized proper nouns (`August`, `Thursday`) are never flagged as an error.

---

## 3. Three New Funny Sentence & Story Games

All three games implement the standard `GameProps` (`{ words, onFinish, onExit }`), use `GameShell`, award 1–3 ⭐ stars via `RewardScreen`, never render native `<input>` elements, and fit **iPhone SE (375×667)**, **iPhone 15 (393×852)**, and **iPad (768×1024 & 1024×768)** with zero horizontal overflow.

### Home Screen Grouping (`src/screens/Home.tsx` & `src/games/meta.ts`)
To keep the Home screen clean (matching `Numberblocks Play Lab`'s two-section layout), add `section: 'words' | 'sentences'` to `GameMeta` and render two headings on Home:
- **🔤 Word games:** `Cube Word 3D`, `Impostor Smash 3D`, `Feed Chompy!`, `Silly or True?`, `Magic Frosting`, `Missing Letters`
- **📝 Sentence & story games:** `Sentence Bridge 3D`, `Sentence Police!`, `Story Director`

### Updated `Today's Star Quest` (`questSequence()` in `src/games/meta.ts`)
Keep Star Quest at **3 games (~5 minutes)**, always ending with **`Feed Chompy!`** (strict unaided recall):
- **Slot 1 (3D Builder):** alternates by day between `cube-word` and `sentence-bridge`.
- **Slot 2 (Pattern / Grammar / Story):** rotates across `impostor-smash`, `silly-true`, `sentence-police`, and `story-director` (`day % 4`).
- **Slot 3 (Unaided Recall Mastery):** always `feed-chompy`.

---

### 🌉 New Game 1: `Sentence Bridge 3D` (`src/games/SentenceBridge3D.tsx`, lazy 3D chunk)
- **Workbook Skills Targeted:**
  - Conjunctions **`because`**, **`so`**, **`if`** + **working-memory missing-word completion** (pp. 57, 59, 61 — e.g. *"The grass is very **[long]**, **[so]** Grandpa cuts it."*).
  - Asking & answering **`WH-Questions`** (`Who, Why, When, Where, How old` + `?`, pp. 45–46 — e.g. Answer: *"Bob is happy because he won a trophy."* → **`[Why]`** `is Bob happy` **`[?]`**).
  - **Subject + Action** matching (pp. 16, 18, 32).
- **Gameplay & Comedy (reusing `src/three/stage.ts`):**
  - A river cuts across the 3D grass stage! Two wooden cliff piers hold placed 3D word-plank blocks with **1 or 2 glowing gap slots** over the water, while a cute 3D toy car/kart waits on the left pier.
  - 3–4 candidate 3D blocks sit on the grassy bank (orbitable/tappable, with a clean 2D plank-bridge fallback when `!webglAvailable()`).
  - **Correct planks:** Snap into the bridge with golden bolts! A **`🏆 X words!`** counter badge (mirroring the workbook's *Number of words* trophy) counts each plank aloud as the toy car zooms across doing a wheelie and honking!
  - **Wrong plank** (e.g. picking `because` instead of `so`, or `.` instead of `?` on a `Why` question): The plank wobbles like jelly and splashes into the water (*boing!*), the car brakes safely with a funny *"BEEP BEEP!"*, and the friend gives a short spoken hint (*"`so` tells what happens next!"* / *"A question starting with Why ends with a question mark!"*).
- **Rounds:** 5 bridges per game (`src/data/sentenceGames.ts`, ~35 curated bridges across `because/so/if`, `WH-questions`, and `Subject + Action`).

---

### 🚨 New Game 2: `Sentence Police!` (`src/games/SentencePolice.tsx`)
- **Workbook Skills Targeted:**
  - Capital letter at the start of every sentence and proper name (pp. 12, 64–66, 72, 84).
  - **No random mid-sentence capitals** (`It Is` → `It is`, `Strong` → `strong`, `FRoddy` → `Froddy`, `SWIMS` → `swims`).
  - **Finger spaces** between glued words (`sleepycat` → `sleepy cat`, `trafficjam` → `traffic jam`, `cutsit` → `cuts it`).
  - Choosing **`.` (Full Stop)** for telling sentences vs **`?` (Question Mark)** for asking sentences (+ lighting up the WH-question word when `?` is chosen, matching p. 45).
- **Gameplay & Comedy:**
  - A cheeky cartoon **Ink-Goblin** scrambles a sentence on a big street sign, leaving **2 or 3 crimes** shown on a badge: **`🚨 Fix 3 Goblin Tricks!`**.
  - Interactive word/letter tokens on the sign respond to taps with slapstick tool animations & Web Audio SFX:
    1. **Shrunk first letter / proper noun** (`in` at start, `bob`, `olaf`, plus dynamic runtime injection of `settings.childName` from `localStorage` if non-empty so she practises capitalizing her own name without storing it in code!): Tap → **Bicycle Pump 💨** inflates `i → I`!
    2. **Sneaky mid-sentence capital** (`Is`, `Strong`, `SWIMS`): Tap → **Shrink-Ray ⚡** zaps `Is → is`!
    3. **Glued words** (`sleepycat` marked by a sticky green splat): Tap → **Karate-Chop Hand ✋** splits `sleepy` · `cat` with a cheerful finger-space gap!
    4. **Missing end mark slot `[   ]`**: Two big buttons at the bottom — **🔨 `.` Full Stop** vs **🪃 `?` Question Mark**. Picking the right end mark bonks the Ink-Goblin off screen, highlights any leading WH-word (`Who/Why/When/Where/What/How`) in gold, and speaks the clean sentence!
  - Tapping an already-correct word gives a gentle *"That part looks great! Look for a goblin trick!"* nudge (after 2 wrong taps, the remaining trick pulses softly).
- **Rounds:** 5 sentences per game (~30 curated goblin sentences in `src/data/sentenceGames.ts`).

---

### 🎬 New Game 3: `Story Director` (`src/games/StoryDirector.tsx`)
- **Workbook Skills Targeted:**
  - Pages 64–66: Ordering **Beginning (1) → Middle (2) → End (3)** + choosing a properly capitalized, spaced **Story Title**.
  - Pages 71–72 & 84: Story WH-questions (*Who / Where / What happens*) & **`Weather Diary` (*Morning → Afternoon → Evening*)**.
  - **Spelling-in-Context Transfer:** Unaided `LetterPad` spelling of 1 key missing word inside the story!
- **Gameplay & Comedy (3 compact stages per mini-movie, 3 mini-movies per game):**
  1. **Order `1 → 2 → 3`:** Three scrambled comic panels (emoji scene + short sentence, tap to hear aloud) sit on a movie clapperboard. Tap them in logical order (`Beginning → Middle → End`, or `Morning → Afternoon → Evening`).
  2. **Pick the Title Banner:** Choose the right **Title** from 2 choices (contrasting proper spacing/title words vs silly/wrong-topic title, e.g. `A Sleepy Cat` vs `A Loud Rocket`).
  3. **Spell the Star Word (`LetterPad`):** One high-value word from the story has a blank (e.g. *"At ______."* → `school`; *"In the morning it was ______."* → `windy`; *"Dad calls Mum ______ he misses her."* → `because`; *"I put the letter into the ______."* → `mailbox`). She spells it on the child-safe `LetterPad` (first attempt records `kind: 'recall'` via `recordResult()`, with Chompy-style 3-second peek & retry on a miss so small screens stay compact and frustration-free).
  4. **`🎬 ACTION!` Payoff:** All 3 comic panels play in a quick 2-second animated strip with sound effects before advancing!
- **Content:** ~12 curated 3-panel stories & weather diaries in `src/data/sentenceGames.ts` using words from the combined bank.

---

## 4. `Book Buddy` Upgrade: `🎲 Silly Idea Spark` (`src/screens/BookBuddy.tsx`)

To cure her **blank-page freeze on Q2–Q4** of her physical Writing workbook without writing the answers for her:
- Add a collapsible **`🎲 Need a sentence idea?`** helper panel inside `BookBuddy` (available on both `intro` and `timing` screens) with 5 pill tabs matching her Writing workbook:
  - **`because`** | **`so`** | **`if`** | **`WH ?`** | **`🌦️ Weather`**
- Tapping **`🎲 New Idea!`** rolls a fun illustrated **picture + oral starter prompt** (spoken aloud, e.g. `🐶 🛁 "The muddy dog jumped in the bath because…"` or `🌦️ Evening: 🌙 cool + ✨ starry`, plus 2–3 tappable **Helper Word Chips** like `muddy`, `because`, `clean` that speak and spell out their letters when tapped).
- Never shows a full completed sentence to copy blindly — it sparks *her own* idea and unblocks spelling of tricky words so she can write Q2–Q4 in her real book before the 5-minute sand timer finishes!

---

## 5. File Map & Technical Constraints

```text
src/
  types.ts                      Add 'wh' | 'sight' to PatternId
  data/patterns.ts              Add 'wh' and 'sight' Pattern definitions
  data/words.ts                 Add ~50 everyday writing words + error coaching (sdool, grss, blcck, comino...)
  data/sentenceGames.ts         Typed banks for Sentence Bridge (35), Sentence Police (30), Story Director (12), and Book Buddy Idea Sparks (25)
  components/WritePad.tsx       Only trigger Little-Letter Bird when entry.word[0] is lowercase
  games/meta.ts                 Add 'sentence-bridge' | 'sentence-police' | 'story-director', section: 'words' | 'sentences', updated 3-step questSequence()
  games/registry.ts             Lazy-load SentenceBridge3D; register SentencePolice & StoryDirector
  games/SentenceBridge3D.tsx    Three.js river-bridge builder (+ 2D fallback) & .css
  games/SentencePolice.tsx      Ink-Goblin capital/space/punctuation fixer & .css
  games/StoryDirector.tsx       1-2-3 comic sequencer + title + LetterPad star-word recall & .css
  screens/Home.tsx              Render "🔤 Word games" and "📝 Sentence & story games" grids + card art
  screens/BookBuddy.tsx         Add collapsible "🎲 Need a sentence idea?" spinner + helper word chips
```

---

## 6. Verification Checklist (Before Merging & Deploying)

1. **Type-Check, Lint & Production Build:** `bunx tsc -p tsconfig.app.json --noEmit`, `bunx oxlint src`, and `bun run build` pass with zero errors; Three.js remains isolated to the lazy 3D chunk.
2. **Multi-Viewport Headless Play-Through (`375×667` iPhone SE, `393×852` iPhone 15, `768×1024` iPad Portrait, `1024×768` iPad Landscape):**
   - Play every new game (`Sentence Bridge 3D`, `Sentence Police!`, `Story Director`) and `Book Buddy` (`Idea Spark`) from start to `RewardScreen` — plus regression check on `Home`, `Star Quest`, `Feed Chompy!`, `Magic Frosting`, and Galaxy mode.
   - Verify **zero horizontal overflow**, **zero cut-off `LetterPad` keys on iPhone SE** (especially in `Story Director` Stage 3), **zero native `<input>` elements** on child screens, **clean WebGL context disposal** when switching between `Cube Word 3D`, `Impostor Smash 3D`, and `Sentence Bridge 3D`, and **zero console/page errors**.
3. **Privacy Scan:** Confirm zero personal names, emails, or photos exist anywhere in tracked files or commit messages (`settings.childName` is read strictly from `localStorage` at runtime).
4. **Deploy:** Open PR, merge to `main`, and confirm GitHub Pages workflow deploys cleanly to `https://vibe9code.github.io/happy-to-letterland/`.

---

## 7. Implementation status (v5 shipped)

- **Word bank:** 360 words (310 + 50). New patterns `wh` (who, why, when, where, what, how, there, their, they, were) and `sight` (school, because, friend, come, coming, very, many, into, under, together, carrot, mailbox, asleep, evening, grandpa, grass, black, strong, pal, traffic); the rest joined existing families (`ey`: happy, angry, sleepy, windy, sunny, rainy, snowy, trophy · `ed`: barked, filled, cheerful · `ar`: scared, horseback · `er`: letter, mother, father · `magic`: wrote, fireplace, envelope · `ew`: afternoon). Her real mix-ups (sdool, grss, blcck, poy, comino…) have their own coaching lines and are Impostor Smash foils; no foil is a real word.
- **Content:** `src/data/sentenceGames.ts` — 35 bridges (16 because/so/if, 10 WH-questions, 9 who + action), 32 Sentence Police lines (2 use the child's name from device settings only), 12 stories / weather diaries, 25 Idea Sparks.
- **Games:** `SentenceBridge3D` (lazy 3D chunk, flat fallback), `SentencePolice`, `StoryDirector` (star word = unaided recall on the first try). Home shows "🔤 Word games" and "📝 Sentence & story games"; Star Quest = [Cube Word 3D | Sentence Bridge 3D by day] → [Impostor Smash | Silly or True? | Sentence Police! | Story Director, day % 4] → Feed Chompy!.
- **Book Buddy:** 🎲 Silly Idea Spark on the intro and timer screens (5 tabs, picture + starter + tap-to-spell helper words).
- **WritePad:** the Little-Letter Bird check runs only when the word starts with a–z.
