import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Friend } from '../components/Friend';
import { TopBar } from '../components/TopBar';
import { BLOCK_BY_CH, BLUEPRINT_BY_ID, STARTER_BLOCKS } from '../data/blocks';
import { CRITTER_BY_ID } from '../data/critters';
import { SECRETS, wordFor } from '../data/town';
import { critterPicture } from '../three/critterArt';
import { sfx, speak, stopSpeech } from '../engine/audio';
import { LIFTED_LEVELS, planMissing, putProblem, standAt, topOf, type Cell, type PutProblem } from '../engine/blocks';
import { resolveWord } from '../engine/chunker';
import { askBuilt, closest, critterSecrets, knownBlocks, tracks } from '../engine/critters';
import { useDiary } from '../engine/diary';
import { daysUntil, useActiveList } from '../engine/lists';
import { getState, isMastered, splitTreat, useProgress } from '../engine/progress';
import {
  addWish,
  askDone,
  build,
  buildStep,
  critterNamed,
  endPlan,
  foundSecret,
  hiddenLetters,
  moveIn,
  openGift,
  placeThing,
  polish,
  putAway,
  refreshAsks,
  shinyThings,
  startPlan,
  syncGold,
  turnThing,
  undoTo,
  upgraded,
  welcomed,
  type BuildStep,
  type Earned,
} from '../engine/town';
import { neighbours, pickWishes, type SecretHit } from '../engine/townRules';
import { BLOCKS_FOR, islandOpen, landSize, sizeOf, thingCount, type Ask, type Resident } from '../engine/townState';
import { useSequencer } from '../games/shared';
import { webglAvailable } from '../three/stage';
import type { Level, WordEntry } from '../types';
import { ArrivalSheet, AskSheet, CritterBook } from './CritterSheets';
import { Town3D } from './Town3D';
import { BuildDock, SleepDock, ThingBar, TownDock } from './TownDock';
import { TownFlat } from './TownFlat';
import { PlanSheet, ToyboxSheet, WishSheet } from './TownSheets';
import type { BuildTap, TownViewHandle } from './townView';
import { useTownClock } from './useTownClock';
import { WishSpell } from './WishSpell';
import './WordTown.css';

type Mode = 'town' | 'wishes' | 'spell' | 'toybox' | 'build' | 'plans' | 'book' | 'ask' | 'arrival';

const HELLOS = [
  'Woof! I love your town!',
  'Make a wish! What shall we build?',
  'Put friends next to each other. Something funny might happen!',
  'Let us build a house with blocks!',
];
const MAX_UNDO = 20;
const PROBLEMS: Record<PutProblem, string | null> = {
  edge: null,
  full: null,
  high: 'Wow, that is as high as the sky!',
  thing: 'Somebody is standing there!',
  bag: 'Your block bag is empty! Spell a word to fill it up!',
};

/** Word Town: whatever she spells comes alive in her own cube town, and gives her blocks to build with. */
export function WordTown({ onExit }: { onExit: () => void }) {
  const state = useProgress();
  const { town, settings } = state;
  const { list, entries, extras, levels, loading } = useActiveList();
  const [gl] = useState(() => webglAvailable());
  const [mode, setMode] = useState<Mode>('town');
  const [land, setLand] = useState(0);
  const [wishes, setWishes] = useState<WordEntry[]>([]);
  /** The word she is spelling: for a new thing, to turn a thing (uid) gold, or a critter's name */
  const [wish, setWish] = useState<{ entry: WordEntry; uid?: string; critter?: string } | null>(null);
  const [bookAt, setBookAt] = useState('');
  const [ask, setAsk] = useState<Ask | null>(null);
  const [guest, setGuest] = useState<Resident | null>(null);
  const [placingUid, setPlacingUid] = useState<string | null>(null);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [grew, setGrew] = useState<number | null>(null);
  const [tool, setTool] = useState(STARTER_BLOCKS[0]);
  const [lifted, setLifted] = useState(false);
  const [undo, setUndo] = useState<BuildStep[]>([]);
  const view = useRef<TownViewHandle>(null);
  const played = useRef(new Set<string>());
  const toastTimer = useRef(0);
  /** She came from Build to spell a word: go back there afterwards. */
  const backToBuild = useRef(false);
  const seq = useSequencer();
  useDiary('word-town', true);
  const { dusk, up } = useTownClock();

  const things = thingCount(town);
  const size = sizeOf(town, land);
  const grid = town.blocks[land];
  const building = mode === 'build' || mode === 'plans';
  const items = useMemo(() => town.items.filter((i) => i.land === land), [town.items, land]);
  const placing = [...town.items, ...town.toybox].find((t) => t.uid === placingUid) ?? null;
  const selected = items.find((t) => t.uid === selectedUid) ?? null;
  const twoLands = islandOpen(town);
  /** Bedtime. She may finish the word or the block step she is on. */
  const asleep = up && mode === 'town' && !placing;
  const critters = useMemo(() => town.critters.filter((c) => c.land === land), [town.critters, land]);
  const asking = useMemo(() => new Set(asleep ? [] : town.asks.open.map((a) => a.critter)), [town.asks.open, asleep]);
  const prints = useMemo(() => tracks(town, land), [town, land]);
  const learned = useMemo(
    () => new Set([...town.items, ...town.toybox].map((t) => t.id).filter((id) => town.gold.includes(id) || isMastered(state.words[id]))),
    [town.items, town.toybox, town.gold, state.words],
  );
  const hidden = useMemo(() => hiddenLetters(state, learned), [state, learned]);
  const ghost = useMemo(() => (town.plan?.land === land ? planMissing(town, town.plan) : []), [town, land]);
  const homework = entries.map((e) => e.id).join(' ');
  const shiny = useMemo(() => shinyThings(state, land, homework.split(' ')), [state, land, homework]);
  const shinyUids = useMemo(() => new Set(shiny.keys()), [shiny]);
  const tall = useMemo(() => items.some((i) => i.y >= LIFTED_LEVELS) || [...grid.slice(144 * LIFTED_LEVELS)].some((ch) => ch !== '.'), [items, grid]);

  const say = useCallback((text: string, ms = 3500) => {
    window.clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = window.setTimeout(() => setToast(null), ms);
  }, []);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const playSecret = useCallback(
    (hit: SecretHit) => {
      if (played.current.has(hit.secret.id)) return;
      played.current.add(hit.secret.id);
      foundSecret(hit.secret.id);
      view.current?.surprise(hit.secret, hit.a, hit.b);
      sfx('chime');
      speak(hit.secret.line);
      say(`🔎 ${hit.secret.line}`);
    },
    [say],
  );

  // First visit since blocks came: show her the full bag. Otherwise friends side by side show off.
  useEffect(() => {
    syncGold();
    const t = window.setTimeout(() => {
      const now = getState().town;
      if (!now.welcomed) {
        welcomed();
        sfx('win');
        const line = `Something new! You have ${now.bag} blocks! Tap Build!`;
        speak(line);
        say(`🧱 ${line}`, 7000);
        return;
      }
      if (!now.upgraded) {
        upgraded();
        if ([...now.items, ...now.toybox].some((i) => !i.id.startsWith('piece:'))) {
          sfx('win');
          const line = 'Surprise! Your things have a brand-new look!';
          speak(line);
          say(`✨ ${line}`, 7000);
          return;
        }
      }
      const here = now.items.filter((i) => i.land === 0);
      const hit = [...neighbours(here), ...critterSecrets(now.critters, here)].find((h) => !played.current.has(h.secret.id));
      if (hit) playSecret(hit);
      else if (now.critters.length === 0 && tracks(now, 0)) {
        const line = 'Footprints! Who was here? Tap them!';
        speak(line);
        say(`👣 ${line}`, 5000);
      }
    }, 1800);
    return () => window.clearTimeout(t);
  }, [playSecret, say]);

  // Critters ask for things once the word list is known, and again on a new day.
  const levelKey = levels.join();
  useEffect(() => {
    if (!loading) refreshAsks(homework.split(' ').map(resolveWord), levelKey.split(',').map(Number) as Level[]);
  }, [loading, homework, levelKey, town.critters.length, town.asks.open.length]);

  // Bedtime
  const modeNow = useRef(mode);
  useEffect(() => {
    modeNow.current = mode;
  }, [mode]);
  useEffect(() => {
    if (!dusk) return;
    const t = window.setTimeout(() => {
      const line = 'The sun is going down. It is almost bedtime!';
      say(`🌇 ${line}`, 6000);
      if (modeNow.current !== 'spell') speak(line);
    }, 300);
    return () => window.clearTimeout(t);
  }, [dusk, say]);
  useEffect(() => {
    if (!up || !building) return;
    const soon = window.setTimeout(() => say('🌙 One more block! Then it is bedtime.', 8000), 0);
    const now = window.setTimeout(() => {
      setMode('town');
      setUndo([]);
      view.current?.look(null);
    }, 20000);
    return () => {
      window.clearTimeout(soon);
      window.clearTimeout(now);
    };
  }, [up, building, say]);
  useEffect(() => {
    if (!asleep) return;
    const t = window.setTimeout(() => {
      setToast(null);
      speak('Good night, Word Town! Everybody is sleeping. See you tomorrow!');
    }, 600);
    return () => window.clearTimeout(t);
  }, [asleep]);

  const quiet = () => {
    seq.next();
    stopSpeech();
  };

  /* ---------- wishes ---------- */

  const makeWish = () => {
    quiet();
    sfx('chime');
    setSelectedUid(null);
    setPlacingUid(null);
    backToBuild.current = mode === 'build';
    const have = new Set([...town.items, ...town.toybox].map((t) => t.id));
    const next = pickWishes(entries, extras, have, daysUntil(list.dictationDate));
    setWishes(next);
    setMode('wishes');
    speak(`Make a wish! ${next.map((w) => w.word).join(', or ')}?`);
  };

  const closeSheet = () => {
    quiet();
    setWish(null);
    setMode(backToBuild.current ? 'build' : 'town');
  };

  /* ---------- critters ---------- */

  /** Is somebody's home ready? Then they move in, with a little show. */
  const lookForNewcomer = () => {
    if (!['town', 'build'].includes(modeNow.current)) return;
    const who = moveIn();
    if (!who) return;
    const c = CRITTER_BY_ID[who.id];
    if (modeNow.current === 'build') backToBuild.current = true;
    setSelectedUid(null);
    setLand(who.land);
    setGuest(who);
    setMode('arrival');
    sfx('win');
    speak(`A new friend! Hello! I am ${c.name}! I brought you ${BLOCK_BY_CH[c.brings].name} blocks!`);
  };

  const guestSettled = () => {
    const id = guest?.id;
    setGuest(null);
    const again = backToBuild.current;
    if (id) setTool(CRITTER_BY_ID[id].brings);
    setMode('town');
    if (again) startBuild();
    if (!id) return;
    window.setTimeout(() => view.current?.dance(id), 500);
    speak(CRITTER_BY_ID[id].hello);
    window.setTimeout(lookForNewcomer, 2500);
  };

  const askLine = (a: Ask) => {
    const { name } = CRITTER_BY_ID[a.critter];
    if ('word' in a) return `${name} asks: Can you spell ${wordFor(a.word)} ${a.kind === 'gold' ? 'again' : 'for me'}?`;
    if (a.kind === 'build') return `${name} asks: Can you put ${a.n} more ${BLOCK_BY_CH[a.block].name} blocks near my home?`;
    return `${name} asks: Can you build a tower for me? ${a.n} blocks high!`;
  };

  const onCritter = (id: string) => {
    const { name, hello } = CRITTER_BY_ID[id];
    if (asleep) {
      speak('Shh! Sleeping!');
      return;
    }
    sfx('squeak');
    setSelectedUid(null);
    const wants = town.asks.open.find((a) => a.critter === id);
    if (!wants) {
      view.current?.dance(id);
      speak(`Hello! I am ${name}! ${hello}`);
      return;
    }
    quiet();
    backToBuild.current = false;
    setAsk(wants);
    setMode('ask');
    speak(askLine(wants));
  };

  const doAsk = () => {
    if (!ask) return;
    quiet();
    const home = town.critters.find((c) => c.id === ask.critter);
    if (ask.kind === 'make' || ask.kind === 'gold') {
      const thing = ask.kind === 'gold' ? town.items.find((i) => i.id === ask.word) : undefined;
      if (thing) setLand(thing.land);
      setWish({ entry: resolveWord(ask.word), uid: thing?.uid });
      setMode('spell');
    } else {
      if (ask.kind === 'build') setTool(ask.block);
      else if (tool === 'take') setTool(STARTER_BLOCKS[0]);
      startBuild(home);
      speak('Let us build!');
    }
    setAsk(null);
  };

  /** Asks that are now done. Returns the thank-you line. */
  const thank = (isDone: (a: Ask) => boolean): string => {
    const done = getState().town.asks.open.filter(isDone);
    for (const a of done) {
      askDone(a.uid);
      window.setTimeout(() => view.current?.dance(a.critter), 700);
    }
    return done.map((a) => `${CRITTER_BY_ID[a.critter].name} says thank you!`).join(' ');
  };
  const thanked = (id: string) => (a: Ask) => 'word' in a && a.word === id;

  const openBook = (at: string) => {
    quiet();
    sfx('tap');
    setSelectedUid(null);
    backToBuild.current = false;
    setBookAt(at);
    setMode('book');
    const c = CRITTER_BY_ID[at];
    speak(town.critters.some((r) => r.id === at) ? `This is ${c.name}!` : 'Who is coming next? Make a home for a new friend!');
  };

  const bookThing = (critter: string, id: string, have: boolean) => {
    quiet();
    if (!have) {
      sfx('pop');
      setWish({ entry: resolveWord(id) });
      setMode('spell');
      return;
    }
    const placed = town.items.find((i) => i.id === id);
    const uid = placed?.uid ?? town.toybox.find((i) => i.id === id)?.uid;
    if (!uid) return;
    const other = town.items.find((i) => i.id !== id && CRITTER_BY_ID[critter].needs.includes(i.id));
    if (other) setLand(other.land);
    else if (placed) setLand(placed.land);
    startPlacing(uid, `Here is your ${wordFor(id)}! Put it close to the other things!`);
  };

  const bookBlocks = (critter: string) => {
    const c = CRITTER_BY_ID[critter];
    const thing = town.items.find((i) => c.needs.includes(i.id));
    quiet();
    setTool(c.block);
    if (thing && thing.land !== land) {
      // The other land has to be drawn first.
      setLand(thing.land);
      setMode('build');
      window.setTimeout(() => startBuild(thing), 900);
    } else startBuild(thing);
    speak(`Put 4 ${BLOCK_BY_CH[c.block].name} blocks here!`);
  };

  /** Hold a thing over the land until she taps a free spot. */
  const startPlacing = (uid: string, line: string) => {
    setMode('town');
    setSelectedUid(null);
    const t = getState().town;
    const here = t.items.filter((i) => i.land === land);
    if (here.length >= sizeOf(t, land) ** 2 && !here.some((i) => i.uid === uid)) {
      say('Your land is full! Put something away first.');
      return;
    }
    view.current?.look(null);
    setPlacingUid(uid);
    speak(line);
  };

  /** A new thing: celebrate if the land just grew, then place it. */
  const arrived = (uid: string, before: number, line: string) => {
    const count = thingCount(getState().town);
    const after = landSize(count);
    if (after > before) {
      setGrew(after);
      sfx('win');
      const island = after === 12 ? ' And there is a bridge to Block Island!' : '';
      startPlacing(uid, `Wow! Your land grew bigger!${island} ${line}`);
      window.setTimeout(() => setGrew(null), 3200);
    } else startPlacing(uid, line);
  };

  const showEarned = ({ blocks: earned, award }: Earned, thanks = '') => {
    const treat = award?.justReachedGoal ? ` You earned ${splitTreat(getState().treatGoal.treat).label}! Go show a grown-up!` : '';
    say(`${thanks ? '❤️ ' : ''}🧱 +${earned + (thanks ? BLOCKS_FOR.ask : 0)} blocks!${award ? ` ⭐ +${award.stars}` : ''}${treat}`, 4500);
  };

  const wishDone = (firstTry: boolean) => {
    if (!wish) return;
    const { entry, uid: old, critter } = wish;
    setWish(null);
    if (critter) {
      const earned = polish(entry.id, firstTry);
      critterNamed(critter);
      showEarned(earned);
      sfx('win');
      setMode('town');
      speak(`You can write my name! I am ${CRITTER_BY_ID[critter].name}!`);
      window.setTimeout(() => view.current?.dance(critter), 300);
      return;
    }
    if (old) {
      const earned = polish(entry.id, firstTry);
      const thanks = thank(thanked(entry.id));
      setMode('town');
      setSelectedUid(null);
      showEarned(earned, thanks);
      window.setTimeout(() => (earned.gold ? view.current?.golden(old) : view.current?.trick(old)), 250);
      sfx(earned.gold ? 'win' : 'pop');
      if (earned.gold) speak(`${thanks} Hooray! Your ${entry.word} turned to gold!`);
      else speak(`${thanks} ${firstTry ? `Great! Spell ${entry.word} again another day, and it turns to gold!` : `Well done! Let us try ${entry.word} again tomorrow.`}`);
      return;
    }
    const before = landSize(thingCount(getState().town));
    const { uid, ...earned } = addWish(entry.id, firstTry);
    sfx('pop');
    const thanks = thank(thanked(entry.id));
    arrived(uid, before, `${thanks} Here is your ${entry.word}! Tap a glowing spot!`);
    showEarned(earned, thanks);
  };

  const makeGold = (uid: string) => {
    const entry = shiny.get(uid);
    if (!entry) return;
    quiet();
    sfx('chime');
    backToBuild.current = false;
    setWish({ entry, uid });
    setMode('spell');
  };

  /* ---------- things ---------- */

  const settled = () => {
    setPlacingUid(null);
    if (backToBuild.current && !up) window.setTimeout(() => startBuild(), 900);
    backToBuild.current = false;
  };

  const onCell = (x: number, z: number) => {
    if (!placing) return;
    const y = standAt(grid, x, z, lifted);
    if (y === null) {
      say('There is no room there.');
      return;
    }
    const { uid, id } = placing;
    placeThing(uid, land, x, y, z);
    if (!getState().town.items.some((i) => i.uid === uid && i.land === land && i.x === x && i.z === z)) return;
    settled();
    sfx('boing');
    seq.next();
    seq.later(() => speak(`${wordFor(id)}!`), 400);
    seq.later(() => {
      const now = getState().town;
      const thing = now.items.filter((i) => i.uid === uid);
      const hit = [...neighbours(now.items, uid), ...critterSecrets(now.critters, thing)].find((h) => !played.current.has(h.secret.id));
      if (hit) playSecret(hit);
      seq.later(lookForNewcomer, hit ? 3500 : 300);
    }, 1400);
  };

  const onThing = (uid: string) => {
    const item = town.items.find((i) => i.uid === uid);
    if (!item) return;
    if (!asleep) setSelectedUid(uid);
    view.current?.trick(uid);
    sfx('squeak');
    speak(`${wordFor(item.id)}!`);
  };

  const gift = () => {
    quiet();
    const before = landSize(thingCount(getState().town));
    const thing = openGift();
    if (!thing) {
      speak('No presents yet. Play a game to get one!');
      say('🎁 Play a game to get a present!');
      return;
    }
    sfx('win');
    backToBuild.current = false;
    arrived(thing.uid, before, `A present! It is a ${wordFor(thing.id)}! Tap a glowing spot!`);
  };

  const travel = () => {
    quiet();
    sfx('whoosh');
    setSelectedUid(null);
    setUndo([]);
    setLifted(false);
    if (mode === 'build') setMode('town');
    const next = land === 0 ? 1 : 0;
    setLand(next);
    speak(next ? 'Welcome to Block Island!' : 'Welcome back to your town!');
  };

  /* ---------- building ---------- */

  const startBuild = (near?: { x: number; z: number }) => {
    backToBuild.current = false;
    setSelectedUid(null);
    setPlacingUid(null);
    setUndo([]);
    setMode('build');
    const t = getState().town;
    const print = t.plan?.land === land ? BLUEPRINT_BY_ID[t.plan.id] : null;
    view.current?.look(near ? { x: near.x, z: near.z } : print && t.plan ? { x: t.plan.x + (print.w - 1) / 2, z: t.plan.z + (print.d - 1) / 2 } : view.current.middle());
  };

  const stopBuild = () => {
    sfx('chime');
    setMode('town');
    setUndo([]);
    view.current?.look(null);
  };

  const refuse = (why: PutProblem) => {
    const line = PROBLEMS[why];
    if (!line) return;
    sfx('squeak');
    speak(line);
    say(line);
  };

  /** One building step that can be undone. */
  const step = (change: () => void): boolean => {
    const before = buildStep();
    change();
    const after = getState().town;
    if (after.blocks === before.blocks) return false;
    setUndo((u) => [...u, before].slice(-MAX_UNDO));
    if (after.plan?.land === land && planMissing(after, after.plan).length === 0) {
      const { name, emoji } = BLUEPRINT_BY_ID[after.plan.id];
      endPlan();
      sfx('win');
      speak(`Hooray! You built a ${name}!`);
      say(`${emoji} You built a ${name}!`, 5000);
    }
    const thanks = thank((a) => askBuilt(after, a));
    if (thanks) {
      sfx('win');
      speak(thanks);
      say(`❤️ ${thanks} 🧱 +${BLOCKS_FOR.ask}`, 5000);
      // The gift is not part of what undo takes back.
      setUndo([]);
    }
    window.setTimeout(lookForNewcomer, 700);
    return true;
  };

  const put = (cell: Cell) => {
    const why = putProblem(getState().town, land, cell);
    if (why) refuse(why);
    else if (step(() => build.put(land, cell, tool))) sfx('pop');
  };

  const onBuild = (tap: BuildTap) => {
    if (tap.on === 'thing') {
      view.current?.trick(tap.uid);
      if (tool !== 'take') refuse('thing');
    } else if (tool === 'take') {
      if (tap.on === 'block' && step(() => build.take(land, tap.block))) sfx('whoosh');
    } else if (tap.on === 'ghost') {
      if (getState().town.bag === 0) refuse('bag');
      else if (step(() => build.fill(tap.x, tap.z))) sfx('pop');
    } else put(tap.next);
  };

  const choosePlan = (id: string) => {
    quiet();
    const near = view.current?.middle() ?? { x: 6, z: 6 };
    setMode('build');
    if (!startPlan(id, land, near)) {
      const line = twoLands && land === 0 ? 'No room here! Try Block Island!' : 'No room here! Move something first.';
      speak(line);
      say(line);
      return;
    }
    const plan = getState().town.plan!;
    const print = BLUEPRINT_BY_ID[id];
    view.current?.look({ x: plan.x + (print.w - 1) / 2, z: plan.z + (print.d - 1) / 2 });
    if (tool === 'take') setTool(STARTER_BLOCKS[0]);
    sfx('chime');
    speak(`Let us build a ${print.name}! Tap the blue shape!`);
  };

  const viewProps = {
    ref: view,
    land,
    size,
    items,
    grid,
    lifted,
    learned,
    hidden,
    shiny: shinyUids,
    night: settings.galaxy || asleep,
    critters,
    asking,
    tracks: prints,
    dusk,
    asleep,
    placing,
    building,
    ghost,
    selected: selected?.uid ?? null,
    bridge: twoLands && !building && !placing,
    onCell,
    onThing,
    onFriend: () => {
      const line = HELLOS[Math.floor(Math.random() * HELLOS.length)];
      sfx('pop');
      speak(line);
      say(line);
    },
    onGround: () => setSelectedUid(null),
    onBridge: travel,
    onCritter,
    onTracks: () => prints && openBook(prints.critter),
    onBuild,
  };
  const looking = mode === 'town' || mode === 'build';
  const moves = [
    ['up', '⬆', 0, 1],
    ['down', '⬇', 0, -1],
    ['west', '⬅', -1, 0],
    ['east', '➡', 1, 0],
  ] as const;

  return (
    <div className="word-town">
      <TopBar
        title={land ? 'Block Island' : 'Word Town'}
        color="#9be88f"
        onHome={() => {
          quiet();
          onExit();
        }}
      />
      <div className="wt-body">
        <div className={`wt-stage${land ? ' island' : ''}${dusk ? ' dusk' : ''}${asleep ? ' asleep' : ''}`}>
          {gl ? <Town3D {...viewProps} /> : <TownFlat {...viewProps} />}

          <div className="wt-chips">
            <span className="wt-chip">
              🏠 {things} {things === 1 ? 'thing' : 'things'}
            </span>
            <span className={`wt-chip wt-bag${building ? ' big' : ''}`} aria-label={`${town.bag} blocks in your bag`}>
              🧱 {town.bag}
            </span>
            {!building && (
              <span className="wt-chip">
                🔎 {town.secrets.length} of {SECRETS.length}
                <span className="wt-long"> secrets found</span>
              </span>
            )}
          </div>
          {looking && (
            <div className="wt-sidebar">
              {twoLands && !placing && !building && (
                <button className="wt-float" onClick={travel} aria-label={land ? 'Go to my town' : 'Go to Block Island'}>
                  {land ? '🏘️' : '🏝️'}
                </button>
              )}
              {mode === 'town' && !placing && !asleep && (
                <button className="wt-float" onClick={() => openBook(closest(town)?.id ?? town.critters[0].id)} aria-label="Friends book">
                  📖
                </button>
              )}
              {tall && (
                <button
                  className={`wt-float${lifted ? ' on' : ''}`}
                  onClick={() => {
                    sfx('tap');
                    setLifted((l) => !l);
                  }}
                  aria-label="Lift the roof"
                  aria-pressed={lifted}
                >
                  👁
                </button>
              )}
            </div>
          )}
          {toast && (
            <div className="wt-toast anim-pop" role="status" key={toast}>
              <span className="wt-toast-friend" aria-hidden>
                <Friend id="biscuit" mood="cheer" />
              </span>
              {toast}
            </div>
          )}
          {!toast && things === 0 && mode === 'town' && <div className="wt-toast">Make a wish and watch it come alive!</div>}
          {grew && (
            <div className="wt-grew anim-bounce" role="status">
              🎉 Your land grew! 🎉
              <small>
                {grew} × {grew}
              </small>
            </div>
          )}
          {gl && looking && (
            <>
              <button className="wt-turn left" aria-label="Turn left" onClick={() => view.current?.turn(-1)}>
                ⟲
              </button>
              <button className="wt-turn right" aria-label="Turn right" onClick={() => view.current?.turn(1)}>
                ⟳
              </button>
            </>
          )}
          {gl &&
            mode === 'build' &&
            moves.map(([name, arrow, right, forward]) => (
              <button key={name} className={`wt-move ${name}`} aria-label={`Look ${name}`} onClick={() => view.current?.nudge(right * 1.6, forward * 1.6)}>
                {arrow}
              </button>
            ))}
        </div>

        <div className="wt-dock">
          {placing ? (
            <>
              <span className="wt-hint">👇 Tap a glowing spot!</span>
              <button className="big-button wt-small" onClick={settled}>
                Later
              </button>
            </>
          ) : asleep ? (
            <SleepDock
              onHome={() => {
                quiet();
                onExit();
              }}
            />
          ) : building ? (
            <BuildDock
              bag={town.bag}
              known={knownBlocks(town)}
              tool={tool}
              canUndo={undo.length > 0}
              planning={town.plan?.land === land}
              onTool={(next) => {
                sfx('tap');
                setTool(next);
                speak(next === 'take' ? 'Tap a block to take it back.' : BLOCK_BY_CH[next].name);
              }}
              onUndo={() => {
                sfx('whoosh');
                undoTo(undo[undo.length - 1]);
                setUndo((u) => u.slice(0, -1));
              }}
              onPlans={() => {
                sfx('tap');
                backToBuild.current = true;
                setMode('plans');
                speak('What shall we build?');
              }}
              onWish={makeWish}
              onDone={stopBuild}
            />
          ) : selected ? (
            <ThingBar
              shiny={shiny.has(selected.uid)}
              onGold={() => makeGold(selected.uid)}
              onMove={() => startPlacing(selected.uid, 'Tap a glowing spot!')}
              onTurn={() => {
                sfx('pop');
                turnThing(selected.uid);
              }}
              onPutAway={() => {
                sfx('whoosh');
                putAway(selected.uid);
                setSelectedUid(null);
                say('🧸 Safe in your toybox!');
              }}
              onDone={() => setSelectedUid(null)}
            />
          ) : (
            <TownDock
              loading={loading}
              toys={town.toybox.length}
              gifts={town.gifts}
              onWish={makeWish}
              onBuild={() => {
                quiet();
                sfx('tap');
                startBuild();
                speak(topOf(grid, 6, 6) ? 'Let us build!' : 'Let us build! Tap the grass!');
              }}
              onToybox={() => {
                quiet();
                sfx('tap');
                backToBuild.current = false;
                setMode('toybox');
              }}
              onGift={gift}
            />
          )}
        </div>

        {mode === 'wishes' && (
          <WishSheet
            wishes={wishes}
            onHear={() => speak(`${wishes.map((w) => w.word).join(', or ')}?`)}
            onClose={closeSheet}
            onPick={(entry) => {
              quiet();
              sfx('pop');
              setWish({ entry });
              setMode('spell');
            }}
          />
        )}
        {mode === 'toybox' && <ToyboxSheet toys={town.toybox} hidden={hidden} onPick={(t) => startPlacing(t.uid, `${wordFor(t.id)}! Tap a glowing spot!`)} onClose={closeSheet} />}
        {mode === 'plans' && (
          <PlanSheet
            active={town.plan !== null}
            onPick={choosePlan}
            onStop={() => {
              endPlan();
              closeSheet();
            }}
            onClose={closeSheet}
          />
        )}
        {mode === 'book' && (
          <CritterBook
            town={town}
            first={bookAt}
            onThing={bookThing}
            onBlocks={bookBlocks}
            onTogether={() => speak('Great! Now put the two things and the blocks close together!')}
            onName={(id) => {
              quiet();
              setWish({ entry: resolveWord(id), critter: id });
              setMode('spell');
            }}
            onHello={(id) => speak(`I am ${CRITTER_BY_ID[id].name}! ${CRITTER_BY_ID[id].hello}`)}
            onClose={closeSheet}
          />
        )}
        {mode === 'ask' && ask && <AskSheet ask={ask} onYes={doAsk} onHear={() => speak(askLine(ask))} onClose={closeSheet} />}
        {mode === 'arrival' && guest && <ArrivalSheet guest={guest} onClose={guestSettled} />}
        {mode === 'spell' && wish && <WishSpell key={wish.entry.id} entry={wish.entry} gold={!!wish.uid} title={wish.critter ? 'Spell my name!' : undefined} picture={wish.critter && critterPicture(wish.critter)} onDone={wishDone} onBack={closeSheet} />}
      </div>
    </div>
  );
}
