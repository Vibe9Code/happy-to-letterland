<img src="assets/icon.svg" width="64" height="64" alt="">

# Happy Spelling

A small, cheerful spelling game for a young child learning PhonicsPlus / Letterland-style phonics, made for an iPad. It practises the weekly dictation words with one big idea: **one sound can need two letters** (`oi` in *coin*, `ea` in *head*, `all` in *fall*). The tricky "heart" letters are shown in gold with a ♥.

Design notes and reasoning live in [PLAN.md](PLAN.md) and [PLAN_REVIEW.md](PLAN_REVIEW.md).

## How to play

- **⭐ Today's Star Quest** (about 5 minutes): 🧊 Cube Word 3D → 🔨 Impostor Smash 3D (or 🤪 Silly or True? on alternate days) → 🦖 Feed Chompy! Feed Chompy always comes last, so every session ends with spelling words from memory.
  - **🧊 Cube Word 3D:** hear the word, then find its letter cubes on a little 3D grass stage (drag or use ⟲ ⟳ to look around) and tap them in order onto the docking rail. Gold cubes with faces are the heart parts. On Levels 2–3 some cubes hide behind bushes and rocks. Goofy decoy cubes look like heart cubes until poked, then they squeak a hint. At the end the word becomes a googly-eyed creature that does a trick. (Devices without WebGL get the flat Word Builder instead.)
  - **🔨 Impostor Smash 3D:** 2–3 towers pop out of trapdoors, all in silly disguises. One holds the real spelling and the others hold impostors (`berd`, `wollet`, `Thirsday`…). Tap the real word: it wins a crown and the impostors explode into mini-cubes. If she taps an impostor, its mustache pops off, the impostors sink straight away, and only the real word stays, in gold.
  - **🦖 Feed Chompy!:** spell the whole word on the a–z pad from memory. Chompy never shows how many letters there are. Right → he turns gold with propeller ears and a rainbow burp. Wrong → "BLEHHH! Too sour!", he sneezes the cubes away, gives a coaching tip (e.g. *After w, use a*), shows a 3-second Peek, and she tries again.
  - **🤪 Silly or True?:** read a funny sentence, tap every word with the target sound (PLM highlighter; Magic-E words get a rainbow arch), then decide "👍 Yes, true!" or "🤪 No way, silly!!".
- **🎂 Magic Frosting** (Write It): she writes with her finger on 4-line paper (☁️ Sky, 🌱 Grass, red Baseline, 🪱 Worm) in frosting inks unlocked with stars (🌈 Rainbow, ✨ Gold Sparkle at 10⭐, 🫧 Fizzy Bubble at 25⭐, 🚀 Galaxy Glow at 50⭐). Practice = Look → Trace → Write → Check; Test = listen like school dictation → Write → Check. At Check, simple shape checks give one friendly tip (🐹 Baseline Mole, 🐦 Little-Letter Bird, 🍒 Cherry-Dot), and the 🪄 Gold Wand highlights the heart letters and the Magic-E arch. She (with a grown-up) taps **Same!** or **Not yet**.
- **🔍 Missing Letters:** a warm-up: see the picture, hear the word, pick which letters fill the gap.
- **📖 Book Buddy:** "Do 1 Book Page with Pip!" A 5-minute sand timer and block tower keep her company while she does a real workbook page; a grown-up's 2-second high-five hold gives +3 ⭐.
- **🌙 Galaxy mode:** the moon button in the top bar switches to a dark starry sky.
- **Word bank:** 300+ Phonics Decoded 6 & 7 words in 3 levels (Level 1 short words, Level 2 longer words, Level 3 multi-heart words like *handkerchief*). Besides the homework words, games mix in bank words: Auto-Mix starts at Level 1, adds Level 2 after 10 learned words and Level 3 after 30, and words she gets wrong come back more often. Grown-ups can pick a fixed level or "Homework list only".
- **Voice:** a woman's English voice is picked automatically; grown-ups can choose another voice on the Grown-ups screen.
- Every game ends with 1–3 stars ⭐, like the Numberblocks game. Every word grows in **🌻 My Garden**: a seed while new, a sprout while practising, and a flower once learned. Every 5 stars a new garden friend arrives.
- The helper friends (Biscuit, Pepper, Mochi and Pip) are the same characters as in the family's Numberblocks Play Lab, and the look matches it. Names given to the friends in either game are shared on the same device.
- A word counts as **learned** only after it is spelled correctly from memory (Feed Chompy, or Magic Frosting in Test mode) on **2 different days**. A miss sends it back to the start.
- Misspellings: the only place a wrong spelling appears is Impostor Smash, briefly, as the thing to reject. It disappears after her first tap. Feed Chompy removes her own wrong spelling at once.

## Updating the weekly words

**In the repo (for every device):** edit [`public/lists/current.json`](public/lists/current.json) and push to `main`:

```json
{
  "title": "Week 12",
  "dictationDate": "2026-12-18",
  "words": ["coin", "head", "fall", "new", "child"]
}
```

- `dictationDate` is `YYYY-MM-DD` (or `""`). The home screen shows a countdown, and unlearned words get priority as the test gets close.
- Words in the built-in word bank (`src/data/words.ts`) come with hand-made sound splits and coaching. Any other lowercase word works too; it is split into sounds automatically.

**On the device:** tap the small **Grown-ups** button on the home screen and press and hold for 2 seconds. There you can set the child's name and keyboard layout (ABC or QWERTY), choose the speaking voice and the word mix, pick this week's words and dictation date (this overrides the published list on that device only), see progress and recent mistakes, and download / restore a backup.

## Development

Needs [Bun](https://bun.sh).

```sh
bun install
bun run dev     # local dev server
bun run build   # type-check + production build into dist/
```

## Deploying

`.github/workflows/deploy.yml` builds and deploys to GitHub Pages on every push to `main` (or run it by hand from the Actions tab).

One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Note that GitHub Pages for a **private** repository needs a paid GitHub plan, and a Pages site is public even when the repo is private.

## Privacy

- The child's name is typed in on the device and never stored in the repo.
- All progress (scores, mistakes, stars, garden) stays in the browser's local storage on that device. Nothing is sent anywhere. Use **Download backup** in the Grown-ups area to keep a copy.
