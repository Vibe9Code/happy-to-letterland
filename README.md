<img src="assets/icon.svg" width="64" height="64" alt="">

# Happy Spelling

A small, cheerful spelling game for a young child learning PhonicsPlus / Letterland-style phonics, made for an iPad. It practises the weekly dictation words with one big idea: **one sound can need two letters** (`oi` in *coin*, `ea` in *head*, `all` in *fall*). The tricky "heart" letters are shown in gold with a ♥.

Design notes and reasoning live in [PLAN.md](PLAN.md) and [PLAN_REVIEW.md](PLAN_REVIEW.md).

## How to play

- **⭐ Today's Star Quest** (about 5 minutes): 🔍 Missing Letters → 🧱 Word Builder → 🧪 Spell It. Spell It always comes last, so every session ends with spelling words from memory.
  - **🔍 Missing Letters:** see the picture, hear the word, pick which letters fill the gap (`c ? n` → `oi`). 3 big choices.
  - **🧱 Word Builder:** hear the word, tap the letter blocks in order. The heart letters come as one gold block (`oi`), and one extra block is the usual mistake (`o`).
  - **🧪 Spell It:** spell the whole word on the a–z pad from memory.
- **✍️ Write It** (from the home screen): she writes with her finger on school-style lines. Practice = Look → Trace → Write → Check; Test = listen like school dictation → Write → Check. The correct word appears under her writing and she (with a grown-up) taps **Same!** or **Not yet**.
- **More words like these:** besides the homework words, every game mixes in other words from the same spelling families (about 60% homework, 40% family words; all homework in the last 3 days before the test). They are listed on the home screen. Grown-ups can switch to "Homework only".
- **Voice:** a woman's English voice is picked automatically; grown-ups can choose another voice on the Grown-ups screen.
- Every game ends with 1–3 stars ⭐, like the Numberblocks game. Every word grows in **🌻 My Garden**: a seed while new, a sprout while practising, and a flower once learned. Every 5 stars a new garden friend arrives.
- The helper friends (Biscuit, Pepper, Mochi and Pip) are the same characters as in the family's Numberblocks Play Lab, and the look matches it. Names given to the friends in either game are shared on the same device.
- A word counts as **learned** only after it is spelled correctly from memory (Spell It, or Write It in Test mode) on **2 different days**. A miss sends it back to the start.
- The app never shows a misspelled word to the child.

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
