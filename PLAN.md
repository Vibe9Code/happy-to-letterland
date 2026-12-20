# Happy Spelling — Plan v4 (Combined PhonicsPlus Bank + 3D Letter-Cubes & Comedy Games)

> **Goal:** Upgrade `Happy Spelling` from flat 2D flashcards into a **hilarious, tactile 3D Letter-Cube & comedy game playground** (inspired by the sibling `Numberblocks Play Lab` / `Cube Pups 3D` Three.js game), powered by a **single combined 200+ word bank** covering the full *Phonics Decoded 6 & 7* syllabus she has already learned in class.

---

## 1. Core Insights Driving v4

1. **Combine everything she already learned into unified levels (no isolated baby chapters):**
   - She has already covered *Phonics Decoded 6* (`-ed`, `wa/wal`, `all/al/alk`, `-old/-oll/-olt`, `-ild/-ind`, `-ey/-y`, `-tion/-sion/-ture`, `-ould`) and *Phonics Decoded 7* (`ir/er/ur/ear`, `ar/or`, `war/wor`, `oi/oy`, short `ea`, `igh`, long-e `ie`, `ou/ow`, `aw/au`, `oo/ou/ue/ew/ui/u`, `was/saw`, split digraphs `a_e/i_e/o_e/u_e`, and 2-syllable/compound words).
   - Instead of splitting patterns into 15 separate menus, **interleave all patterns together across 3 difficulty tiers** (just like `Numberblocks Play Lab`'s Easy / Normal / Hard), while keeping **This Week's Dictation Words** prioritized whenever a test date is set.

2. **Why she loves `Cube Pups 3D` — and why 2D quizzes feel like homework:**
   - In `Numberblocks Play Lab` (`Cube Pups 3D`), she plays with **real Three.js 3D cubes** on a grass checkerboard stage with soft shadows, **kawaii faces on the blocks**, finger-drag 3D camera rotation, bouncy cube drops, and joyful animations (plus 🌙 **Galaxy Dark Mode**).
   - Flat 2D multiple-choice buttons feel like another worksheet. v4 introduces **lazy-loaded Three.js 3D Letter-Cubes** and **slapstick comedy reactions** so every word feels like a toy, while strictly preserving **unaided recall mastery** and **screen handwriting**.

3. **Target her exact error & homework-avoidance profile:**
   - **`o` substitutions after `w` or before `l`** (`wallet` vs `wollet`, `fall` vs `foll`/`fol`).
   - **Multi-syllable & blend letter drops** (`destroy`, `handkerchief`, `towel`, `pleasant`, `breakfast`, `trombone`, `notebook`, `blindfold`).
   - **Multi-step completion habit**: finishing *both* PLM sound highlighting *and* the comprehension answer (`Yes / No`).
   - **Handwriting mechanics**: sitting letters on the red baseline (no sinking below), starting with lowercase letters (no random mid-sentence capitals), dotting `i`/`j`, and marking the PLM vowel team / Magic-E arch (`o⌒e`).

---

## 2. Combined Word Bank (~200+ Words Across 3 Interleaved Tiers)

All *Phonics Decoded 6 & 7* patterns live in **one unified bank** (`src/data/words.ts`), tagged by **Difficulty Level (1 / 2 / 3)** and supporting **multiple heart chunks** (`heartChunks: number[]`) plus **split-digraph arches** (`splitArch?: [number, number]` for `a_e`, `i_e`, `o_e`, `u_e`):

- **⭐ Level 1 — Quick Words (1-Syllable Mixed Review, ~80 words)**
  - Interleaves: `new, chew, stew, screw, blue, glue, fruit, suit, soup, broom, coin, boil, spoil, point, boy, toy, head, bread, thread, sweat, health, fall, tall, chalk, salt, walk, wash, swan, watch, wasp, child, wild, mild, blind, grind, gold, fold, hold, sold, bolt, roll, bird, shirt, skirt, third, girl, stir, nurse, hurt, turn, curl, purse, church, earth, learn, high, light, fight, sight, chief, thief, field, shield, cloud, loud, found, mouth, south, mouse, owl, crowd, growl, frown, claw, straw, shawl, warm, wart, word, worm, could, would, should, was, saw`.
- **⭐⭐ Level 2 — Big Builders (2-Syllable, Compounds & Suffixes, ~85 words)**
  - Interleaves: `wallet, water, birthday, thirty, Thursday, purple, sister, hammer, winter, butter, silver, teacher, early, feather, heavy, weather, breakfast, noisy, toilet, poison, oyster, destroy, annoy, enjoy, joyful, royal, frighten, midnight, sunlight, tightrope, briefcase, windshield, believes, flower, towel, allow, cloudy, drowsy, counter, thousand, sawdust, jigsaw, awful, launch, August, haunt, auntie, rescue, statue, suitcase, cartoon, baboon, igloo, music, trombone, notebook, bluebell, newspaper, jewel, overalls, sidewalk, baseball, goldfish, blindfold, seatbelt, necktie, footprint, bedside, honey, donkey, money, chimney, jelly, station, action, question, fiction, vision, picture, jumped, kissed, sneezed, trapped, twisted, handful, helpless, kindness`.
- **⭐⭐⭐ Level 3 — Boss Mix (Tricky Multi-Sound & Personal Mistake Magnet, ~35+ words + dynamic mistakes)**
  - Interleaves multi-chunk boss words (`handkerchief, ointment, astronaut, lightning, lighthouse, earthworm, pleasant, revision, mansion, queue, bruise, cruise, nightgown, forward, expected, quizzed, butterfly, surprise`) **plus** automatic injection of any word she previously missed + active weekly homework words.

**Grown-ups Controls:**
- Pick default tier (**Auto-Mix by Mastery**, **Level 1**, **Level 2**, or **Level 3**) or toggle **"Homework list only"**.
- Existing `public/lists/current.json` + on-device weekly dictation override & 3-day test countdown remain intact.

---

## 3. The 5 Funny & 3D Games Lineup

Shared across the app: **Biscuit, Pepper, Mochi & Pip**, **woman's British English voice**, **⭐ 1–3 Stars & Garden critters**, and a new 🌙 **Galaxy Dark Mode** switch in the top bar (matching `Numberblocks Play Lab`).

### 🧊 Game 1: `Cube Word 3D` (Three.js — Spin, Hunt & Snap 3D Letter-Cubes!)
- **Why she'll love it:** Built with **Three.js** (`three`, lazy-loaded on game open) with the exact tactile feel of `Cube Pups 3D`: wooden grass checkerboard, soft shadows, touch-drag 3D camera rotation, and **kawaii smiling faces** on the Gold Heart cubes!
- **Gameplay & Comedy:**
  - Hear the target word (`"breakfast!"`, `"wallet!"`, `"coin!"`). A silly cartoon gust of wind / giant puppy sneeze scatters **3D Letter & Syllable Cubes** around the 3D block stage (in Level 2–3, some cubes sit on top of or behind obstacle blocks so she **spins the 3D stage with her finger** to spot them!).
  - One or two **Goofy Decoy Cubes** (e.g., `wo` for `wallet`, `ol` for `fall`, `berd` vowel `er` for `bird`) wear sleepy/silly expressions — poking a decoy makes it hop, fart bubbles, and squeak a 3-word hint (*"Pffft! Try w-a!"*).
  - Tapping valid cubes in order launches them in a bouncy 3D arc onto the **Magnetic Docking Rail** (`[break]` + `[fast]`, `[w]` + `[al]` + `[let]`, `[c]` + `[oi]` + `[n]`).
  - **Payoff:** When completed, the snapped cubes **fuse into a living 3D Word-Block Creature** with googly eyes that does a **backflip / helicopter spin / disco bounce** while chanting the spelling!

### 🦖 Game 2: `Feed Chompy!` (Slapstick Monster Comedy — Full `a–z` Unaided Recall)
- **Role:** Replaces dry cauldron typing as the **core unaided `a–z` recall game** (100% counts toward 2-day mastery; word length is never spoiled!).
- **Gameplay & Comedy:**
  - **Chompy** (an animated, expressive 3D-styled Block Monster wearing a napkin bib) sits center-stage with a rumbling tummy, eyes tracking every key she taps on the child-safe single-story `a–z` `LetterPad`.
  - Every letter tapped tosses a **3D Sugar-Cube Letter** into Chompy's mouth (*"munch! chomp!"*) as his cheeks puff bigger and bigger!
  - **Correct recall:** Chompy gulps, turns sparkly gold, sprouts **propeller ears / burps a rainbow of stars**, and pops out the **Gold Heart Word** (with PLM underline & Magic-E arch `o⌒e`).
  - **Wrong attempt:** Chompy makes a hilarious **"BLEHHH! Too sour! 🍋🤪"** cross-eyed face and sneezes the cubes clean off screen (wrong spelling vanishes immediately!), gives targeted spoken coaching (`wollet` → *"After w, use a: w, a, l, l, e, t!"*), shows a 3-second 👀 Peek card, and lets her feed him from memory!

### 🔨 Game 3: `Impostor Smash 3D` (Three.js Pop-Up Towers — PhonicsPlus Proofreading)
- **Role:** Trains the exact visual spelling discrimination tested in her workbook (`bird` vs `berd`, `turn` vs `tirn`, `purple` vs `perple`, `Thursday` vs `Thirsday`, `wallet` vs `wollet`, `fall` vs `foll`, `boy` vs `boi`, `cloud` vs `clowd`, `station` vs `stasion`).
- **Gameplay & Comedy:**
  - On the 3D board, **2 or 3 3D Block Towers** pop out of trapdoors! One is the **Real Word Hero**; the foils wear **silly fake mustaches / goofy glasses**.
  - Hear the word + see the emoji clue → tap the real spelling!
  - **Correct tap:** A giant **Golden Star Crown** lands on the real word (highlighting its heart pattern + rule badge: `♡ long = ur`, `front/middle = oi`, `back = oy`), while the silly impostors **explode into bouncing mini-cubes**!
  - **Wrong tap:** The impostor's fake mustache pops off with a *boing!* (*"Hehe, disguised! Use u-r in purple!"*), all impostors sink away immediately, and the real word towers up in gold so only the correct spelling stays on screen.

### 🤪 Game 4: `Silly or True?` (PLM Magic Highlighter + Comedy Yes/No)
- **Role:** Directly mirrors her workbook's multi-step sentence pages (pp. 12, 27, 38, 104, 166–168) so she builds the automatic habit of **completing BOTH Step (i) Highlighting AND Step (ii) Answering**.
- **Gameplay & Comedy:**
  - Displays a genuinely funny question (e.g., *"Can a marble statue chew juicy fruit in a blue suit?"* — badge: **`🖍️ Highlight 4 sounds!`**).
  - **Step 1 (PLM Zapper):** She taps each word containing the target sound family; a neon **PLM Highlighter** marks the vowel team (and draws an animated **rainbow arch `u⌒e` / `o⌒e`** on split digraphs!) as the counter ticks `4 → 3 → 2 → 1 → Unlocked!`.
  - **Step 2 (Comedy Verdict):** Two giant buttons bounce in: **`👍 Yes, true!`** vs **`🤪 No way, silly!!`**. Answering triggers a goofy cartoon gag animation (e.g., statue's teeth popping out on a pineapple! 🗿🍍💥).

### 🎂 Game 5: `Magic Frosting Pad` (Upgraded `Write It` — Screen Handwriting + PLM Wand)
- **Role:** Turns avoided blank-line handwriting into a creative toy while directly fixing the 4 handwriting issues flagged by her teacher (baseline sinking, mid-sentence capitals, missing `i` dots, and missing PLM marks).
- **Upgrades over v2 `Write It`:**
  - **Unlockable Magic Inks:** Write with 🌈 *Rainbow Frosting*, ✨ *Gold Sparkle*, 🫧 * Fizzy Bubble*, or 🚀 *Galaxy Glow* ink on school 4-line paper (Sky, dashed Grass, bold Red Baseline, Worm line).
  - **Friendly Spatial Line Helpers (No flaky OCR — fast geometric stroke-bounds analysis!):**
    - *Baseline Mole:* If non-descender strokes sag below the red baseline (`wollet` issue), a cute mole peeks up: *"Keep letters sitting right on the red line!"*
    - *Little-Letter Bird:* If the first letter towers into the sky zone on a word without `b/d/f/h/k/l/t` (`Child` / `Bread` capital issue), a tiny bird chirps: *"Use a small lowercase letter at the start!"*
    - *Cherry-Dot Reminder:* On words containing `i` or `j` (`bird, shirt, child, coin`), shows a cheerful *"Did you dot your `i`?"* wink before checking.
  - **1-Tap PLM Gold Wand:** At Check, tapping the **PLM Wand** highlights the heart chunk(s) and draws any **Magic-E arch (`o⌒e`)** right onto the model word while frosting sparkles celebrate!
  - Keeps **Practice** (`Look → Trace → Write → Check`) and **Test** (`Dictation → Write → Check`, counts toward 2-day unaided mastery).

*(Note: `Missing Letters` stays available in Practice / Quick Warm-Up or folded cleanly as Level 1 warm-up, while **Today's Star Quest (~5 min)** runs a punchy 3-game comedy medley: **🧊 Cube Word 3D → 🔨 Impostor Smash 3D (or 🤪 Silly or True?) → 🦖 Feed Chompy!** so every daily quest is hilarious AND ends with strict unaided spelling recall!)*

---

## 4. Bonus: ⏱️ `Book Buddy` (Clearing Out Sticky-Tabbed Physical Homework Pages!)

- Small, cheerful button on Home: **"📖 Do 1 Book Page with Pip!"**
- Runs a cozy **5-minute sandglass / block-tower builder** while she finishes 1 real `Copy these words!` or `Spell with PLM` page in her physical workbook. When finished, a 2-second **Grown-up High-Five Hold** awards **+3 ⭐ Bonus Stars** toward her next Garden critter!

---

## 5. Technical & Architecture Plan

- **3D Engine:** Install `three` + `@types/three`, dynamically imported (`React.lazy` / `import('three')`) inside `src/three/` so the Home screen loads instantaneously and Three.js (~155 KB gzipped) only loads when opening `Cube Word 3D` or `Impostor Smash 3D`. Clean WebGL disposal on unmount (no WebGL context leaks on iOS Safari!).
- **Data Model (`src/types.ts`, `src/data/words.ts`, `src/data/sentences.ts`):**
  - Upgrade `WordEntry` to support `level: 1 | 2 | 3`, `heartChunks: number[]` (for 2-sound words like `notebook`, `birthday`, `tightrope`), `splitArch?: [number, number]` (for PLM Magic-E arches), `syllables?: string[]` (so multi-syllable words never explode into 11 tiny tiles on iPhone), and `foils?: string[]` (curated PhonicsPlus sound-alike foils for `Impostor Smash 3D`, never persisted on screen after tap).
  - Curate **200+ words** and **40+ funny `Silly or True?` sentences** directly from her *Phonics Decoded 6 & 7* curriculum.
- **Galaxy Dark Mode:** Add the 🌙 toggle to `TopBar.tsx` + CSS theme tokens matching `Numberblocks Play Lab`.
- **Privacy & Responsive Rules:**
  - Zero personal names, photos, or private details anywhere in code, docs, or git history.
  - Full iPhone SE (375×667), iPhone 15 (393×852), and iPad (portrait & landscape) fit verified in headless browser with zero horizontal overflow, zero native `<input>` during child gameplay, and clean `bun run build`.

---

## 6. Implementation status (v4 shipped)

- Word bank: 310 words (Level 1: 167, Level 2: 109, Level 3: 34), 23 Magic-E arches, 35 multi-heart words; 50 Silly or True? sentences in `src/data/sentences.ts`.
- Games: `CubeWord3D.tsx`, `ImpostorSmash3D.tsx` (Three.js in `src/three/stage.ts`, lazy chunk), `FeedChompy.tsx` (replaces Spell It), `SillyTrue.tsx`, Magic Frosting (`WriteIt.tsx` + `WritePad.tsx`), `MissingChunk.tsx` warm-up; `WordBuilder.tsx` remains only as the no-WebGL fallback for Cube Word.
- Book Buddy (`#/book-buddy`), Galaxy mode toggle, grown-ups tier selector (Auto-Mix / Level 1–3) and "Homework list only".
- Checked in headless Chromium (SwiftShader WebGL) at 375×667, 393×852, 768×1024 and 1024×768: every game reaches its results card, no horizontal overflow, no native inputs on child screens, no console errors.
