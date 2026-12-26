# Happy Spelling — Plan v7 (Word Town grows into a block world)

> **Why v7:** Word Town is the first game she chooses to stay in (44 things made). But her land stops growing at 40 things, each tile holds one ready-made model, and nobody lives there or needs anything. She is about to run out of reasons to come back.
>
> **Goal:** a world she builds **block by block** (the Minecraft idea) where **cube critters move in when she makes them a home** (the Pokopia idea), and where **spelling is what makes everything**.

v1–v6 are finished; their plans are in the git history of this file.

**Rules that stay:** everything is saved on the device only. No names, emails or photos in the repo. All existing progress keeps working. No native `<input>` on child screens. Woman's voice by default. Original look, names and creatures only: nothing copied from Minecraft, Pokémon or any other game or show. No fighting, no catching, nothing can be lost or die.

---

## 0. How the ideas fit together

| Idea | In our game | What she practises |
|---|---|---|
| Blocks you dig and stack | Words fill her **block bag** | Spelling from memory |
| A home attracts a creature | A critter needs two words and some blocks near each other | Spelling words she *wants* |
| Friends teach you new moves | Every critter brings a **new kind of block** | One sound family per critter |
| Creatures ask for things | "Can you make me a …?" | This week's homework words |
| Upgrading your things | Spell it again on another day → it **turns gold** | Review on a second day, which is how a word counts as learned |

**The loop (about 2–3 minutes, then it starts again):** a critter wants something → spell it → place it and get blocks → build → someone new moves in → they bring a new block.

**The risk:** building is so nice that she stops spelling. So blocks come *only* from spelling and finished games, and the bag runs out by itself after a few minutes. Nothing is ever locked in the middle of an idea: moving, turning and taking blocks back are always free.

---

## Milestone A — Blocks (first release)

### A1. Protect her town first
- Before the first v7 save, copy the raw saved data once to `htl.progress.backup-v6`. Grown-ups gets "Go back to the copy from before the update" (with a confirmation). "Reset all progress" deletes the copy too.
- If saved data cannot be read, keep the raw text in `htl.progress.unreadable` instead of overwriting it.
- Her things keep their exact place and turn. Tested with a 44-thing save.

### A2. Stacking blocks
- A **🧱 Build** button next to "Make a wish". Tap the ground or the top of a block to stack; tap the side of a block to attach. Up to 6 blocks high.
- **6 starter blocks:** grass, wood, brick, stone, water, white. 12 more arrive with the critters (B1).
- Tools: block picker (big pictures), 🔨 take away (the block goes back in the bag), ↩ undo (last 20 steps), 👁 lift the roof (hides everything above level 2, to see inside a house).
- Things can stand on blocks. A block cannot be put into a thing. Taking away the block under a thing lets it drop gently.
- **Easy to hit on a phone:** Build zooms in to about 6×6 tiles, each at least 40 px wide at 375 px. Pinch to zoom and two fingers to move; arrow buttons do the same.
- **Blueprints:** 5 see-through shapes to fill in: little house, tower, bridge, castle wall, rainbow arch (20–40 blocks each). One tap fills a whole column. She may ignore them or change them.

### A3. Where blocks come from

| She does | Blocks |
|---|---|
| Spells a word right first time | 10 |
| Spells it after a mistake | 6 |
| Turns a thing gold | 15 |
| Finishes any other game | 10, plus the present as now |
| Opens v7 for the first time | 2 for each thing she already has (at least 20, at most 100) |

A small house needs about 40 blocks: 4–6 words.

### A4. Turn it gold
- A thing whose word she got right on an earlier day, but has not learned yet, shows a small ✨. Tap → **Make it gold** → spell it from memory. Right = gold base, fireworks, 15 blocks. Wrong = help and practice as usual; it can be tried again tomorrow.
- It uses the existing rule (right from memory on 2 different days), so her 44 things become her review cards.

### A5. A second land
- At 40 things a bridge appears to **Block Island**: an empty 12×12 land with sand and sea around it. She has it at once.
- A 🗺 button switches land. Only one land is drawn at a time, so the game stays smooth.

---

## Milestone B — Critters (second release)

### B1. Twelve critters
- Each is our own cube model, belongs to one sound family, and has a **real word from that family as its name**, so she learns to spell her friends' names.
- A critter moves in when its two things and 4 blocks of one kind are within 3 tiles of its home spot. Any order; things she already has count.
- On arrival: a little show, the critter says its name, and it brings its new block.

| Critter | Family | Needs these words | + 4 blocks | Brings |
|---|---|---|---|---|
| Dew, a snail | ew | fruit, grass | water | ice |
| Coil, a springy bug | oi | coin, ball | brick | rainbow |
| Feather, a round chick | ea | bread, bird | grass | leaf |
| Chalk, a white mole | all | wall, school | stone | chalkboard |
| Bolt, a robot fox | old | gold, car | stone | metal |
| Honey, a bear | ey | key, flower | wood | honeycomb |
| Curl, a lamb | er | fern, cloud | grass | wool |
| Storm, a baby dragon | ar | corn, church | brick | roof |
| Midnight, a bat | igh | light, owl | stone | glowing lamp |
| Cloudy, a puffy fish | ou | cow, swan | white | glass |
| Paw, a kitten | aw | straw, mouse | wood | door |
| Cupcake, a hedgehog | magic e | cake, snake | brick | candy |

### B2. Critter book
- 📖 button: 12 pages. Not yet met = a dark shape, footprints and pictures of what it needs, ticked when she has it. **Tap a missing picture to spell that word now.** No written words on the page, as everywhere else in Word Town.
- Met = the critter, its hearts (1–5) and its sound family. A heart comes from doing its requests.
- The page of the critter closest to moving in opens first. The town also shows its footprints, so there is always an obvious next thing.

### B3. Requests
- At most 3 speech bubbles in the town at once, new ones each day. Tap one to hear it.
- **Make me a …** (about half): a homework word first, otherwise a word from the critter's family she has not learned yet.
- **Make it gold** (about a quarter): a word that is ready for its second day.
- **Build me …** (about a quarter): "a tower 4 blocks high", "3 water blocks next to my home".
- Reward: a heart, 10 blocks and a silly dance. An unanswered request just changes the next day; nobody gets sad.

### B4. Life in the town
- Critters walk around, sit on benches, sleep in the evening, and meet each other. At least 8 new secret pairs using critters.
- At most 12 critters move at once.

### B5. Sunset (a gentle end)
- The better this works, the harder it is to stop. Grown-ups gets **Word Town time per day: 10 / 15 / 20 / 30 minutes / no limit**, 20 by default.
- 2 minutes before the end the light turns golden and Biscuit says it is almost bedtime. At the end she finishes the word or building step she is on, the critters go to sleep, and she can look around but not build until tomorrow. Star Quest and the other games stay open.

### B6. Grown-ups page
- Per day: Word Town minutes, **words spelled**, and things turned gold. This shows whether she is still learning or only building.

---

## Technical notes
- `TownState` gains (all validated in `normalizeTown`): `land` and `y` on placed things (default 0), `blocks: string[]` (one string per land, 12×12×6, one character per block), `bag`, `unlocked` blocks, `critters: { id, land, x, z, hearts }[]`, `requests`, `started` (starter blocks given). `version` stays 1.
- New files: `src/engine/blocks.ts` (pure rules: put, take, attach, drop, blueprint match), `src/engine/critters.ts` (home check, requests), `src/data/critters.ts`, `src/data/blocks.ts`, `src/three/blockMesh.ts`. `WordTown.tsx` (426 lines) is split by mode before anything is added.
- Blocks are drawn as one instanced mesh per material; faces hidden between blocks need no special work at this size (at most 864 per land).
- `stage.ts` gains two-finger zoom and move, and the tapped face (`normal`). Other 3D games must behave as before.
- Without WebGL: the flat grid shows the top block of each tile and its height. Every rule still works.
- Saving after each block must not stutter: write at most every 400 ms, and at once when the page is hidden.

---

## Done when
1. Type check, lint (no new warnings) and build pass. Three.js stays in its own lazy chunk; no `__stage` in `dist`.
2. A v6 save with 44 things opens with every thing in the same place and turn, starter blocks given once, and Block Island open. The backup copy exists and can be restored.
3. **Rules tests:** stacking, attaching, taking away, dropping, undo and blueprints never create or lose a block (10,000 random steps).
4. **All 12 critters can be reached** by a simulated player using only spelled words and starter blocks.
5. **Still learning:** a simulated 15-minute visit that spends every block at one block per 2 seconds includes at least 10 words from memory, and every homework word is asked at least every 2 days.
6. Played through at 375×667, 393×852, 768×1024 and 1024×768, and without WebGL: build, blueprint, gold, island, book, move-in, requests, sunset, reload. Tiles at least 40 px in Build mode. No overflow, no errors.
7. **Smooth:** one full land (400 blocks, 60 things, 12 critters): under 300 draw calls and no leaked WebGL contexts after 10 visits. Real speed is checked on her own device.
8. The nine older games and Star Quest still pass their play-throughs.
9. No personal data in tracked files. Each milestone is its own PR, merged and live.

---

## Status: both milestones built (25 December 2026)

**What the checks showed**

| Check | Result |
|---|---|
| 20,000 random building steps | no block or thing created or lost |
| v6 save with 44 things | same places and turns, 88 starter blocks once, copy made and restored |
| 12 critters, 20 random runs | all reached, with about 24 spelled words |
| 14 simulated days, 15-minute visits | 10 words at least, 11 on average; every homework word asked at least every 2 days |
| Full land (400 blocks, 60 things, 12 critters) | 155 draw calls per frame on average, 233 at most; 1 canvas after 10 visits |

**Different from the plan**
- **Shadows** in Word Town are redrawn every third frame. That is what keeps a full land under 300 draw calls.
- **Requests** stop at 6 a day, so they stay special. A "make me a…" picks the homework word she has not seen for longest.
- **Spell my name** was added to the critter book: a friend's name, spelled from memory, gives a heart.
- **A miss on a gold try** restarts the two-day count for that word, as a miss does in every other game.
- **Block Island** opens with the 🏝️ button and with a bridge at the edge of the land.
- There are 10 new secret pairs with critters (the plan asked for 8).

**Not checked:** a real iPhone or iPad (touch, voices, speed). All tests ran in a desktop browser at phone and tablet sizes.

---

## After v7: a model for every word (26 December 2026)

**Why:** only 71 of the 360 words had their own model. 191 were a box with an emoji on it, and 98 became a town piece that had nothing to do with the word (*new* → road, *head* → fence).

- All 340 words that can be pictured have a new model in one soft toy style, in five sets by theme. The 71 older models were replaced too. The look, the parts and a design for every word are in `tools/STYLE.md` and `tools/designs/`.
- The pictures in Word Town (wishes, spelling, toybox, requests, critter book, flat view) are drawn from the models, not emoji.
- 20 words nobody can draw become cube letters. They wait in a present whenever she still has to remember them.
- Her older things change too: same place, same gold. She hears about it once.
- Secret pairs still work with every word that worked before (*cupcake* still counts as a cake).
- The 4 puppies, the 12 critters and the road, path, fence, bench, bridge and flag got the same look the same day: same friends, softer shapes (`tools/designs/friends.md`). Each is one model in `src/data/models/` (`pups`, `critters1`, `critters2`, `pieces`).
- The models load only with Word Town. A full land (400 blocks, 60 things, 12 critters) needs about 200 draw calls and 250,000 triangles per frame.
- **Not checked:** speed on a real iPhone or iPad.

---

## Not in this goal (v8 ideas)
Decide after about a week with the play diary.
- **Walk around inside the town** as one of the pups, with the camera behind.
- **Critter powers:** tap a critter to use its trick (Dew waters plants so they grow, Storm lights lamps).
- **More lands:** snow, night forest, sky islands.
- **Signs she writes herself:** full sentences built from word blocks.
- **Photo mode** to show the town to family.

Left out on purpose: monsters, health, hunger, crafting tables, playing online, anything to buy.
