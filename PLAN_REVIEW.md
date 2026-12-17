# Review of PLAN.md (v2, by Carbon)

**Verdict:** v2 is a real improvement over v1. It switches from a single linear worksheet flow to a set of games built on one shared word engine, it adds a dictation game she does on real paper, and it covers the iPad problems (no native `<input>`, audio clipping). But it has four problems that should be fixed before building:

1. **One of the five mistakes is misread.** That error then shaped a whole game mode and its coaching lines.
2. **Most of the games test recognition, but the teacher's complaint is about recall.**
3. **The mastery rule is too easy to satisfy.** A word can "bloom" without her ever spelling it from memory on a later day.
4. **Phase 1 is far too big.** It would take weeks, and she needs help with *this week's* dictation.

The fixes below are ordered by impact.

---

## 1. Must fix

### 1.1 Re-check the diagnosis against the notebook photo

| Target | What she wrote | Plan's reading | Notes |
|---|---|---|---|
| new | `nt`? (hard to read) | `nt` | **Ask her or the teacher.** A `nu`-type error and a `nt`-type error mean different things. |
| fall | **`fol`** | `for` (Game 7, Basket Mode A) | The last letter is a straight `l`, not an `r`. **She heard the /l/.** The coaching line "feel your tongue lift for /l/" fixes a problem she doesn't have. |
| child | `chi?ld`: an extra letter after `i` (`y`/`a`/`q`) | `chiyld` | She *added* a letter for the long /aɪ/. That means she already knows long vowels often need more than one letter. |
| head | `hed` | `hed` | ✓ |
| coin | `con` | `con` | ✓ |

**What the errors have in common:** `con`, `hed`, `fol` (and probably `new`) all follow the same rule: **one letter per sound.** She splits words into sounds well. She just doesn't yet know that *one sound can need 2–3 letters* (`oi`, `ea`, `a`+`ll`), or which letters to use (`child`). This is good news: it's one narrow, teachable idea. It is not five separate problems needing five separate mnemonic systems.

**Changes needed:**
- **`-all`:** drop the "`-all` vs `or`" contrast and the "tongue up" coaching. Teach it as **"the word `all` hides inside": f + all, b + all, c + all, t + all.** She almost certainly already knows `all`. Also teach the double `ll` (Letterland/PhonicsPlus "floss" rule: f/l/s/z double at the end of a short one-syllable word). Her real gap is `o→a` plus one `l` instead of two.
- **Coaching lines:** use her *actual* error patterns: `fol → fall`, `con → coin`, `hed → head`.
- **Make "one sound, two letters" the main idea of the whole app.** Every pattern pack should teach this one rule, rather than having its own mascot story.

### 1.2 Games need more recall, less recognition

The teacher's complaint is about **writing words from memory**. Picking the right answer from 4 options is a much easier skill and doesn't carry over well to writing. In v2:

- **Recognition (choose from options):** Bubble Pop, Memory Pairs, Basket Sorter, Missing Chunk.
- **Mostly recognition, presented as recall:** Potion Chef uses a *small set of letter bubbles* (`f a l l o r e`). From a tray that small, a child can piece the word together by elimination. Recall & Write works the same way.
- **True recall:** only Owl Dictation (tablet keyboard or paper).

**Changes needed:**
- Any game that awards the **Solo Spelling** petal must use the **full a–z School Keyboard**, not a small set of letter tiles.
- Make **Paper Dictation** (Game 8B) a **core** feature, not optional. Build the full **Look → Say → Cover → Write → Check** routine around it. It's the closest match to her class test, it's the cheapest game to build, and it's the only game that practises pencil-on-paper recall.

### 1.3 Stop showing her misspelled words

Bubble Pop shows `hed`, `con`, `chiyld` as bubbles. Memory Pairs and the Star Report also show misspellings. These are **the exact wrong spellings she already makes.** Research on adults (Jacoby & Hollingshead, 1990) found that just seeing misspellings makes people more likely to misspell those words later. For a 6-year-old who is still forming her word memories, the risk is probably higher.

**Changes needed:**
- Bubble Pop distractors should be **real words only** (`coin` / `corn` / `cone` / `can`, `head` / `heed` / `had` / `hid`).
- Missing Chunk already avoids this, because the finished word is always spelled correctly. Keep it that way.
- When she makes a mistake, show the correct word large and briefly. Don't leave her wrong spelling on screen.

### 1.4 Make the mastery rule stricter

Right now each petal is a `boolean` earned once. She could light all 4 petals in a single 5-minute session and never be tested again until the flower blooms.

**Changes needed:**
- A word counts as **mastered** only after **2 correct unaided spellings on 2 different days** (keyboard or paper).
- A **miss** moves the word back to Leitner box 1 and shows a fresh bud. Petals can stay as decoration, but they shouldn't count toward mastery.
- **Plan around the dictation date.** The parent enters "dictation on Friday", and the scheduler makes sure each word is recalled on at least 2–3 different days before then.
- Add the **real success measure** to the Verification checklist: *her school dictation scores, and whether she spells the 5 words correctly on paper one week later.*

### 1.5 Child privacy on a public site

GitHub Pages sites are public, and project Pages from a private repo need a paid GitHub plan. The plan hard-codes **the child's real name** into file names (e.g. a `<Name>sGarden.tsx` component), the UI, and the content, along with her school mistakes and workbook details.

**Changes needed:**
- Ask for the child's name on first launch and store it only in `localStorage`. Use generic names in code (`Garden.tsx`).
- Don't put her notebook photo or a list of her errors in the repo.
- Also consider dropping **"Letterland"** from the public title. It's a trademark, and the plan already says to use only original characters.

---

## 2. Should fix

### 2.1 Too many overlapping games and reward currencies
- **Duplicate mechanics.** Potion Chef, Rainbow Notebook Mode 3 and Owl Dictation Mode A are all "tap letters in order". Merge them into one **Spell It** game with three skins/modes.
- **Every new game is another set of rules for a 6-year-old to learn.** Six good games are better than eight half-finished ones.
- **Too many reward currencies.** The plan has Sun Drops, Golden Seeds, Double Golden Seeds, Rainbow Seeds, Golden Pet Eggs, Mystery Stickers, Pet Treats and Streak Rainbows. Use **one currency** (seeds) and **one collection** (the garden).

### 2.2 The handwriting engine is the biggest build risk, and it isn't the main problem
Building waypoint stroke checks for 26 letters (direction, tolerance, Apple Pencil) is a lot of work. Fussy checkers also frustrate kids. In the photo her letters are readable. What's wrong is the spelling.
- **Defer stroke tracing to Phase 3.** For handwriting, use an animated stroke-order demo plus real-paper practice.
- **Match her school notebook.** The dictation book in the photo has **single ruled lines**, not 4-line paper. Paper Dictation and the printable sheets should offer the same layout she's tested on.

### 2.3 Content accuracy
- **"Super-I Rebels" includes `-old`.** `cold`/`gold` are an `o` pattern, not `i`. Teach `-ild`/`-ind` first and leave `-old` for later.
- **Short-`ea` list:** drop `read` (it has two pronunciations), `dead` (a grim word for a 6-year-old), and `weather` / `feather` / `breakfast` (too many syllables for now). Keep `head`, `bread`, `ready`, `heavy`.
- **Short vs long `ea` sorting (Mode C):** postpone until `head`/`bread` are mastered. Teaching both sounds of `ea` at the same time as the spelling adds confusion.
- **Use the school's stories and the school's order.** The plan invents its own mnemonics ("Tall Ball Wall", "Super-I Rebels", "Grape Twins"). If they clash with the stories her teacher uses, she'll have two competing stories for each pattern. **Ask the teacher or check the book for the stories they use,** and build Worlds 1–5 from the **actual PhonicsPlus book's unit order**, not invented worlds.

### 2.4 Data model bug: "chunks" are not the same as "sounds"
The Sound Train needs one carriage per **sound**, but `chunks` mixes teaching chunks with single sounds:
- `fall` → `["f","all"]` = 2 chunks, but 3 sounds (/f/ /ɔː/ /l/)
- `child` → `["ch","i","ld"]` = 3 chunks, but 4 sounds

So `phonemeCount` will disagree with the carriages. Model the two separately:

```ts
graphemes: [{ g: "f", p: "f" }, { g: "a", p: "ɔː", heart: true }, { g: "ll", p: "l", heart: true }],
teachChunks: ["f", "all"],          // used by Missing Chunk / Word Family games
heartIndices: number[],             // some words have 2 tricky parts
```

Also: `id = word` breaks for words spelled the same but said differently (`read`). Use `word#n`.

### 2.5 The QR sync idea doesn't work on iPad
- **Scanning a QR code on an iPad opens Safari, not the Home Screen app.** The two have separate storage, so the import lands in the wrong place. This is the very sandbox problem the plan says it solves.
- **Safari can wipe saved data.** It may delete `localStorage`/IndexedDB for a site that isn't installed if it goes ~7 days unused. Progress could disappear.

**Simpler fix (the parent can push to the repo):**
- Weekly lists live in `public/lists/2026-w51.json`. The app fetches the latest list, so sync isn't needed for word lists.
- Install to Home Screen, call `navigator.storage.persist()`, and add a "Download backup" button for progress.
- Drop `lz-string` + QR from the MVP.

### 2.6 Audio script has no TTS provider or voice chosen
`scripts/generate-audio.mjs` doesn't say which service or voice it uses. Also, even neural TTS produces isolated sounds badly.
- **Words and sentences:** pick one provider that supports SSML `<phoneme alphabet="ipa">` (e.g. Azure or Google en-GB) and note that it needs an API key at **build time** only.
- **Isolated sounds** (/ɔɪ/, /e/…): **have the parent record the ~20 needed once** with the recorder.
- **iOS:** unlock `AudioContext` and `speechSynthesis` on the first tap. iOS won't play audio before a user gesture.

---

## 3. Recommended game lineup (6 games, more recall)

| # | Game | Skill | Change from v2 |
|---|---|---|---|
| 1 | **Missing Chunk Detective** | Recall the tricky part | Keep. Add a **Word Family Ladder** mode: same chunk, rotating first letters (`_all` → b/c/f/t/w). |
| 2 | **Sound Train** | Sounds → letter groups | Keep. Use the `graphemes` model (one carriage per *sound*; `ll` is one carriage). |
| 3 | **Spell It** (Potion Chef skin) | **Full-keyboard recall** | Merges G7 + G6 Mode 3 + G8A. Full a–z pad, coaching for her specific errors. |
| 4 | **Paper Dictation** (Owl Teacher) | Pencil recall: Look-Say-Cover-Write-Check | Made **core**. Parent or child marks ⭐/🌱, and the result updates the scheduler. |
| 5 | **Bubble Pop** | Fast listening | **Real-word distractors only.** |
| 6 | **Memory Pairs / Basket Sorter** (alternating) | Word families and where letters go (`oi`/`oy`, `ew`/`ui`) | Merged into one "pattern" slot. No misspelled cards. |
| — | Rainbow 4-Line tracing | Letter formation | **Deferred to Phase 3.** |

**Daily Star Quest (5–6 min):** 1 warm-up (Bubble/Pairs) → 1 pattern game (Chunk/Train) → **always finish with Spell It**, where she recalls each due word from memory.

---

## 4. Revised phases (ship small, watch her play, iterate)

**Phase 1: one weekend, ready for next dictation**
- Vite + React + TS, Andika font, GitHub Pages deploy, hash routing.
- Word data for the 5 target words plus ~20 family words (`-all`, `oi`, short `ea`, `-ild`, `ew`).
- Weekly list from `public/lists/*.json`, plus a dictation date.
- Games: **Missing Chunk**, **Sound Train**, **Spell It**, **Paper Dictation**.
- Scheduler (Leitner + "≥2 days before test"), one reward currency, and a simple sticker screen.
- Audio: TTS fallback, unlocked on first tap. Pre-generated clips if a provider is chosen.

**Phase 1.5: after a week of watching her play**
- Add Bubble Pop and Memory Pairs/Basket Sorter.
- Add the Workbook Buddy timer. It's tiny to build and directly answers the teacher's "incomplete homework" complaint.
- Tune or remove whatever she avoids.

**Phase 2:** garden and pets, parent portal UI (list builder, auto-chunker, mistake log), printable sheets, parent voice recorder.

**Phase 3:** PWA offline mode, stroke-tracing engine, worlds following the PhonicsPlus book's units.

---

## 5. Questions to settle before building
1. What exactly did she write for **"new"** (`nt`? `nu`?) and for the extra letter in **"child"**?
2. **Which PhonicsPlus book/unit** is she on, and what **stories or rhymes** does her teacher use for `oi`, `ea`, `ew`, and `all`?
3. **Dictation day** each week, and how many words?
4. **Device:** iPad with finger, Apple Pencil, or a laptop?
5. Is it OK to put her first name in the public site? (Recommended: no; enter it on the device only.)
