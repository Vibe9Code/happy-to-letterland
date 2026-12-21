import type { Grapheme, Level, PatternId, WordEntry } from '../types';

/**
 * The combined Phonics Decoded 6 & 7 word bank (PLM methodology), tagged by difficulty:
 *   Level 1 — Quick Words (1 syllable, mixed review)
 *   Level 2 — Big Builders (2 syllables, compounds, endings)
 *   Level 3 — Boss Mix (tricky multi-sound words)
 *
 * Spec mini-language (one string per word), space-separated TEACH CHUNKS:
 *   *ea      a heart chunk (the tricky letters, shown in gold with ♥)
 *   *ea=ee   heart chunk with a sound key (display label /ee/, used by coaching)
 *   ^e       a Magic-E: silent e joined by a PLM arch to the closest heart vowel before it (o⌒e)
 * e.g. "br *ea k fast" → breakfast, "tromb *o n ^e" → trombone, "n *o t ^e b *oo k" → notebook.
 * Joined chunks must spell the word — checked when the bank loads.
 */

/** Consonant digraphs and vowel teams for splitting plain (non-heart) chunks into sounds. */
const GROUPS = ['tch', 'igh', 'ch', 'sh', 'th', 'wh', 'ph', 'ck', 'ng', 'nk', 'll', 'ss', 'ff', 'zz', 'qu',
  'ee', 'ea', 'ai', 'ay', 'oa', 'ow', 'ou', 'oi', 'oy', 'oo', 'ew', 'ue', 'ui', 'ie', 'ar', 'or', 'er', 'ir', 'ur', 'aw', 'au'];
const DEFAULT_SOUND: Record<string, string> = { c: 'k', ck: 'k', ll: 'l', ss: 's', ff: 'f', zz: 'z' };

function plainGraphemes(chunk: string): Grapheme[] {
  const out: Grapheme[] = [];
  let i = 0;
  const lower = chunk.toLowerCase();
  while (i < chunk.length) {
    const hit = GROUPS.find((x) => lower.startsWith(x, i));
    const g = chunk.slice(i, i + (hit ? hit.length : 1));
    const key = DEFAULT_SOUND[g.toLowerCase()] ?? g.toLowerCase();
    out.push({ g, sound: `/${key}/`, soundKey: key });
    i += g.length;
  }
  return out;
}

/** Default sound key for a heart chunk, per pattern (display label + coaching). */
const HEART_KEY: Partial<Record<PatternId, Record<string, string>>> = {
  ew: { ew: 'oo', ue: 'oo', ui: 'oo', oo: 'oo', ou: 'oo', u: 'yoo', ueue: 'yoo' },
  oi: { oi: 'oi', oy: 'oi' },
  ea: { ea: 'e' },
  all: { all: 'aw', al: 'aw' },
  wa: { a: 'o' },
  war: { ar: 'or', or: 'er' },
  er: { ir: 'er', er: 'er', ur: 'er', ear: 'er' },
  ar: { ar: 'ar', or: 'or', are: 'air' },
  igh: { igh: 'eye', ie: 'eye' },
  ie: { ie: 'ee' },
  ou: { ou: 'ow', ow: 'ow' },
  aw: { aw: 'aw', au: 'aw' },
  old: { o: 'oh' },
  ild: { i: 'eye' },
  ey: { ey: 'ee', y: 'ee' },
  tion: { tion: 'shun', sion: 'zhun', ture: 'cher' },
  ould: { oul: 'u' },
  ed: { ed: 'ed', ful: 'ful', less: 'less' },
  magic: { a: 'ay', i: 'eye', o: 'oh', u: 'yoo', e: 'ee', oo: 'oo' },
  wh: { wh: 'w', ow: 'ow' },
  sight: { ch: 'k', ss: 's', ck: 'k', str: 'str', ff: 'f', rr: 'r', ai: 'ay', ee: 'ee', au: 'o' },
};

interface Extra {
  realWordDistractors?: string[];
  coaching?: Record<string, string>;
  /** Extra workbook foils for Impostor Smash, tried before the automatic ones */
  foils?: string[];
  /** Syllables, e.g. "hand ker chief" — used to split long chunks into cubes */
  syl?: string;
}

type Row = [spec: string, emoji: string, sentence: string, extra?: Extra];

function parse(pattern: PatternId, level: Level, [spec, emoji, sentence, extra]: Row): WordEntry {
  const teachChunks: string[] = [];
  const heartChunks: number[] = [];
  const graphemes: Grapheme[] = [];
  let lastHeartVowel = -1;
  let splitArch: [number, number] | undefined;
  for (const tok of spec.split(' ')) {
    if (tok.startsWith('^')) {
      const letters = tok.slice(1);
      teachChunks.push(letters);
      graphemes.push({ g: letters, sound: '/silent/', soundKey: 'silent', heart: true });
      if (lastHeartVowel >= 0 && !splitArch) splitArch = [lastHeartVowel, graphemes.length - 1];
      continue;
    }
    if (tok.startsWith('*')) {
      const [letters, key] = tok.slice(1).split('=');
      heartChunks.push(teachChunks.length);
      teachChunks.push(letters);
      const soundKey = key ?? HEART_KEY[pattern]?.[letters.toLowerCase()] ?? letters.toLowerCase();
      graphemes.push({ g: letters, sound: `/${soundKey}/`, soundKey, heart: true });
      if (/^[aeiou]$/i.test(letters)) lastHeartVowel = graphemes.length - 1;
      continue;
    }
    teachChunks.push(tok);
    graphemes.push(...plainGraphemes(tok));
  }
  const word = teachChunks.join('');
  if (graphemes.map((g) => g.g).join('') !== word) throw new Error(`grapheme mismatch: ${word}`);
  if (heartChunks.length === 0) throw new Error(`no heart chunk: ${word}`);
  if (extra?.syl && extra.syl.replace(/ /g, '') !== word) throw new Error(`syllable mismatch: ${word}`);
  return {
    id: word.toLowerCase(),
    word,
    graphemes,
    teachChunks,
    heartChunk: heartChunks[0],
    heartChunks,
    ...(splitArch ? { splitArch } : {}),
    ...(extra?.syl ? { syllables: extra.syl.split(' ') } : {}),
    ...(extra?.foils ? { foils: extra.foils } : {}),
    pattern,
    level,
    emoji,
    sentence,
    realWordDistractors: extra?.realWordDistractors,
    coaching: extra?.coaching,
  };
}

function group(pattern: PatternId, levels: Partial<Record<Level, Row[]>>): WordEntry[] {
  return ([1, 2, 3] as Level[]).flatMap((lv) => (levels[lv] ?? []).map((row) => parse(pattern, lv, row)));
}

/* ------------------------------------------------------------------ the /oo/ team: oo ou ue ew ui u */

const EW = group('ew', {
  1: [
    ['n *ew=yoo', '✨', 'I have a new pencil.', {
      realWordDistractors: ['now', 'net', 'nut'],
      coaching: {
        nu: 'The /yoo/ at the end of new is spelled e, w. n, e, w.',
        noo: 'At the end of a word, /oo/ is often spelled e, w. n, e, w.',
        nue: 'Good try! In new we use e, w. n, e, w.',
      },
    }],
    ['f *ew=yoo', '🍇', 'I ate a few grapes.'],
    ['fl *ew', '🐦', 'The bird flew up high.'],
    ['gr *ew', '🌱', 'The plant grew tall.'],
    ['ch *ew', '😋', 'Chew your food slowly.'],
    ['bl *ew', '💨', 'The wind blew my hat away.'],
    ['dr *ew', '🖍️', 'She drew a big red heart.'],
    ['st *ew', '🥘', 'Mum made a hot stew.'],
    ['cr *ew', '🚢', 'The ship has a happy crew.'],
    ['thr *ew', '⚾', 'He threw the ball to me.'],
    ['scr *ew', '🔩', 'Dad turned the screw.'],
    ['d *ew=yoo', '💧', 'There is dew on the grass.'],
    ['bl *ue', '🔵', 'The sky is blue today.', { foils: ['bloo'] }],
    ['gl *ue', '🧴', 'Stick the paper with glue.'],
    ['tr *ue', '✅', 'Is that story true?'],
    ['cl *ue', '🕵️', 'The detective found a clue.'],
    ['fr *ui t', '🍓', 'I eat fruit every day.', { foils: ['froot'] }],
    ['s *ui t', '🤵', 'Dad wears a black suit.'],
    ['s *ou p', '🥣', 'The soup is too hot.'],
    ['gr *ou p', '👨‍👩‍👧', 'We work in a group.'],
    ['br *oo m', '🧹', 'Sweep the floor with a broom.'],
    ['f *oo d', '🍱', 'The dog wants some food.'],
    ['r *oo m', '🛏️', 'Tidy your room, please.'],
    ['r *oo f', '🏠', 'A cat is on the roof.'],
    ['st *oo l', '🪑', 'Sit on the little stool.'],
    ['sm *oo th', '🪨', 'The stone feels smooth.'],
  ],
  2: [
    ['resc *ue', '🚒', 'The firefighter came to rescue us.'],
    ['stat *ue', '🗿', 'The statue stands in the park.'],
    ['s *ui t c *a s ^e', '🧳', 'Pack your suitcase for the trip.'],
    ['c *ar t *oo n', '📺', 'We watched a funny cartoon.'],
    ['bab *oo n', '🐒', 'The baboon climbed the tree.'],
    ['igl *oo', '🧊', 'An igloo is made of snow.'],
    ['m *u=yoo sic', '🎵', 'I like to dance to music.'],
    ['bl *ue bell', '🔔', 'A bluebell is a little blue flower.'],
    ['n *ew spaper', '📰', 'Grandpa reads the newspaper.', { syl: 'news pa per' }],
    ['j *ew el', '💎', 'The queen has a shiny jewel.'],
    ['f *oo=u tprint', '👣', 'I saw a footprint in the sand.', { syl: 'foot print' }],
  ],
  3: [
    ['fr *ui t c *a k ^e', '🍰', 'Grandma baked a fruitcake.'],
    ['n *ew b *or n', '👶', 'The newborn baby is sleeping.'],
    ['h *ar p *oo n', '🐋', 'The sailor held a harpoon.'],
    ['w *ou nded', '🩹', 'The wounded bird got better.'],
    ['bl *ue berr *y=ee', '🫐', 'I put a blueberry on my cake.', { syl: 'blue ber ry' }],
    ['q *ueue', '🧍', 'We waited in a long queue.', { foils: ['qeue', 'cue'] }],
    ['br *ui se', '🤕', 'I got a bruise on my knee.'],
    ['cr *ui se', '🛳️', 'We went on a cruise.'],
  ],
});

/* ------------------------------------------------------------------ oi / oy */

const OI = group('oi', {
  1: [
    ['c *oi n', '🪙', 'I found a shiny coin.', {
      realWordDistractors: ['corn', 'cone', 'can'],
      coaching: {
        con: 'The /oi/ needs two letters, o and i: c, o, i, n.',
        coyn: 'o y likes the END of a word. In the middle we use o, i: c, o, i, n.',
        coon: 'Listen: /oi/. That is o and i holding hands: c, o, i, n.',
        kon: 'Coin starts with c, and /oi/ is o, i: c, o, i, n.',
        koin: 'Coin starts with c: c, o, i, n.',
      },
    }],
    ['*oi l', '🫒', 'We cook with oil.'],
    ['b *oi l', '♨️', 'Boil the water for tea.'],
    ['s *oi l', '🪴', 'Plant the seed in the soil.'],
    ['j *oi n', '🤝', 'Come and join the game.'],
    ['p *oi nt', '👉', 'Point to the moon.'],
    ['f *oi l', '🌯', 'Wrap the sandwich in foil.'],
    ['c *oi l', '🐍', 'The snake is in a coil.'],
    ['sp *oi l', '🎁', "Don't spoil the surprise!"],
    ['n *oi se', '📢', 'What a loud noise!'],
    ['m *oi st', '💦', 'The cake is soft and moist.'],
    ['b *oy', '👦', 'The boy is running fast.', {
      coaching: { boi: 'At the END of a word, /oi/ is spelled o, y: b, o, y.' },
    }],
    ['t *oy', '🧸', 'This is my favourite toy.'],
    ['j *oy', '😊', 'She jumped with joy.'],
  ],
  2: [
    ['t *oi let', '🚽', 'Wash your hands after the toilet.'],
    ['n *oi sy', '🥁', 'The drums are very noisy.'],
    ['p *oi son', '☠️', 'The witch made a poison apple.'],
    ['*oy ster', '🦪', 'An oyster lives in the sea.'],
    ['destr *oy', '🔨', "Please don't destroy my tower.", { syl: 'de stroy' }],
    ['ann *oy', '🦟', 'Flies annoy me.'],
    ['enj *oy', '🍦', 'I enjoy ice cream.'],
    ['j *oy ful', '🥳', 'It was a joyful party.'],
    ['r *oy al', '👑', 'The royal king waved.'],
    ['b *oi ling', '🫖', 'The water is boiling.'],
  ],
  3: [
    ['*oi ntment', '🧴', 'Put ointment on the cut.', { syl: 'oint ment' }],
    ['c *ow b *oy', '🤠', 'The cowboy rode a horse.'],
  ],
});

/* ------------------------------------------------------------------ short ea */

const EA = group('ea', {
  1: [
    ['h *ea d', '🙆', 'Put your hat on your head.', {
      realWordDistractors: ['had', 'hid', 'heed'],
      coaching: {
        hed: 'The /e/ in head is spelled e, a. h, e, a, d.',
        hedd: 'The /e/ in head is spelled e, a. h, e, a, d.',
        heed: 'Good listening! In head, the /e/ is e, a: h, e, a, d.',
      },
    }],
    ['br *ea d', '🍞', 'I like bread with jam.'],
    ['thr *ea d', '🧵', 'Put the thread in the needle.'],
    ['spr *ea d', '🧈', 'Spread the butter on the toast.'],
    ['br *ea th', '🌬️', 'Take a big deep breath.'],
    ['sw *ea t', '💦', 'Running makes me sweat.'],
    ['h *ea lth', '🍎', 'Fruit is good for your health.'],
  ],
  2: [
    ['r *ea dy', '🏁', 'Are you ready to go?'],
    ['h *ea vy', '🏋️', 'This bag is very heavy.'],
    ['f *ea ther', '🪶', 'The bird lost a feather.'],
    ['w *ea ther', '🌦️', 'The weather is sunny today.'],
    ['sw *ea ter', '🧶', 'Put on your warm sweater.'],
    ['inst *ea d', '🥛', 'Have milk instead of juice.'],
    ['br *ea kfast', '🍳', 'We eat breakfast at seven.', { syl: 'break fast' }],
    ['s *ea=ee tbelt', '💺', 'Click your seatbelt in the car.', { syl: 'seat belt' }],
  ],
  3: [['pl *ea sant', '🌷', 'We had a pleasant walk.', { syl: 'pleas ant' }]],
});

/* ------------------------------------------------------------------ all / al / alk */

const ALL = group('all', {
  1: [
    ['f *all', '🍂', 'Watch the leaves fall.', {
      realWordDistractors: ['fill', 'full', 'fell'],
      coaching: {
        fol: 'You heard the l, great! Now find the word "all" inside: f + all = fall.',
        fal: 'So close! all has two l letters: f, a, l, l.',
        foll: 'So close! The /aw/ is spelled with a: f, a, l, l.',
        for: 'f, o, r spells "for". For fall, find "all" inside: f, a, l, l.',
      },
    }],
    ['b *all', '⚽', 'Kick the red ball.'],
    ['c *all', '📞', 'I will call my friend.'],
    ['t *all', '🦒', 'The giraffe is very tall.'],
    ['w *all', '🧱', 'The cat sat on the wall.'],
    ['sm *all', '🐭', 'The mouse is very small.'],
    ['h *all', '🚪', 'Hang your coat in the hall.'],
    ['m *all', '🛍️', 'We went to the shopping mall.'],
    ['st *all', '🍎', 'We bought apples at the stall.'],
    ['ch *al k', '🖍️', 'Draw a hopscotch with chalk.'],
    ['s *al t', '🧂', 'Put a little salt on the chips.'],
    ['w *al k', '🚶', 'We walk to school.'],
    ['t *al k', '🗣️', 'Please talk quietly.'],
  ],
  2: [
    ['f *oo=u tb *all', '🏈', 'We play football after school.'],
    ['s *i d ^e w *al k', '🛣️', 'Walk on the sidewalk.'],
    ['b *a s ^e b *all', '⚾', 'He hit the baseball far.'],
    ['over *all s', '👖', 'The farmer wears blue overalls.'],
  ],
});

/* ------------------------------------------------------------------ a after w (wa / wal) */

const WA = group('wa', {
  1: [
    ['w *a sh', '🧼', 'Wash your hands before lunch.', { foils: ['wosh'] }],
    ['sw *a n', '🦢', 'A white swan swims on the lake.', { foils: ['swon'] }],
    ['w *a tch', '⌚', 'I wear a watch on my wrist.', { foils: ['wotch'] }],
    ['w *a sp', '🐝', 'A wasp buzzed past my ear.', { foils: ['wosp'] }],
    ['w *a s', '🕰️', 'It was a sunny day.', { foils: ['woz', 'wuz'] }],
  ],
  2: [
    ['w *a llet', '👛', 'Mum keeps money in her wallet.', {
      foils: ['wollet', 'wallat'],
      coaching: {
        wollet: 'After w, the letter a says /o/: w, a, l, l, e, t.',
        wolet: 'After w, use a, and two l letters: w, a, l, l, e, t.',
        walet: 'Great a! Now two l letters: w, a, l, l, e, t.',
      },
    }],
    ['w *a=aw ter', '💧', 'Drink a glass of water.', { foils: ['worter', 'wotter'] }],
  ],
});

/* ------------------------------------------------------------------ war / wor */

const WAR = group('war', {
  1: [
    ['w *ar m', '🧣', 'My scarf keeps me warm.', { foils: ['worm'] }],
    ['w *ar t', '🐸', 'The toad has a wart.'],
    ['w *or d', '🔤', 'Can you spell this word?', { foils: ['wurd', 'werd'] }],
    ['w *or m', '🪱', 'A worm wiggled in the mud.', { foils: ['wurm', 'werm'] }],
    ['w *or k', '🛠️', 'We work hard at school.'],
  ],
  3: [
    ['f *or w *ar d', '➡️', 'Take one step forward.'],
    ['*ear th w *or m', '🪱', 'An earthworm lives in the soil.'],
    ['b *oo kw *or m', '📚', 'A bookworm loves to read.'],
    ['backw *ar d', '⬅️', 'Can you walk backward?'],
  ],
});

/* ------------------------------------------------------------------ -old / -oll / -olt */

const OLD = group('old', {
  1: [
    ['g *o ld', '🥇', 'She won a gold medal.', { foils: ['goald', 'gould'] }],
    ['f *o ld', '📄', 'Fold the paper in half.'],
    ['h *o ld', '🤲', 'Hold my hand.'],
    ['s *o ld', '🏷️', 'The house was sold.'],
    ['c *o ld', '🥶', 'Ice is very cold.'],
    ['b *o ld', '🦸', 'The bold knight was brave.'],
    ['t *o ld', '💬', 'Mum told me a story.'],
    ['b *o lt', '⚡', 'A bolt of lightning flashed.'],
    ['r *o ll', '🎳', 'Roll the ball to me.', { foils: ['role', 'rowl'] }],
    ['tr *o ll', '👹', 'The troll lives under the bridge.'],
  ],
  2: [
    ['g *o ldfish', '🐠', 'My goldfish swims in a bowl.', { syl: 'gold fish' }],
    ['bl *i nd f *o ld', '🙈', 'Wear a blindfold for the game.'],
  ],
});

/* ------------------------------------------------------------------ -ild / -ind */

const ILD = group('ild', {
  1: [
    ['ch *i ld', '🧒', 'Every child likes to play.', {
      realWordDistractors: ['chill', 'chin', 'mild'],
      coaching: {
        chiyld: 'Just one i says /eye/ in child. No y needed: c, h, i, l, d.',
        chiald: 'Just one i says /eye/ in child: c, h, i, l, d.',
        chield: 'Just one i says /eye/ in child: c, h, i, l, d.',
        chighld: 'Before l d, one i is enough: c, h, i, l, d.',
        chyld: 'Use i, not y, in the middle: c, h, i, l, d.',
      },
    }],
    ['w *i ld', '🦁', 'A lion is a wild animal.'],
    ['m *i ld', '🍲', 'The soup is mild, not spicy.'],
    ['k *i nd', '💗', 'Be kind to your friends.'],
    ['f *i nd', '🔍', 'Can you find my shoe?'],
    ['m *i nd', '🧠', 'Use your mind to think.'],
    ['bl *i nd', '🪟', 'Pull down the blind.'],
    ['gr *i nd', '☕', 'Grind the coffee beans.'],
  ],
  2: [
    ['beh *i nd', '🌳', 'Hide behind the tree.'],
    ['k *i ndness', '🤗', 'Thank you for your kindness.', { syl: 'kind ness' }],
  ],
});

/* ------------------------------------------------------------------ -ey / -y */

const EY = group('ey', {
  1: [['k *ey', '🔑', 'I lost the key to the door.']],
  2: [
    ['hon *ey', '🍯', 'Bees make sweet honey.', { foils: ['hony', 'honee'] }],
    ['donk *ey', '🫏', 'The donkey has long ears.', { foils: ['donky', 'donkee'] }],
    ['mon *ey', '💰', 'I save my money in a box.', { foils: ['mony', 'munny'] }],
    ['chimn *ey', '🏠', 'Smoke comes out of the chimney.', { foils: ['chimny'] }],
    ['monk *ey', '🐵', 'The monkey ate a banana.'],
    ['jell *y', '🍮', 'The jelly wobbles on the plate.', { foils: ['jelley'] }],
  ],
});

/* ------------------------------------------------------------------ -tion / -sion / -ture */

const TION = group('tion', {
  2: [
    ['sta *tion', '🚉', 'The train is at the station.', { foils: ['stasion', 'stashun'] }],
    ['ac *tion', '🎬', 'The director shouted "Action!"', { foils: ['acsion', 'akshun'] }],
    ['ques *tion', '❓', 'Can I ask a question?'],
    ['fic *tion', '📖', 'A monster story is fiction.'],
    ['vi *sion', '👓', 'Glasses help my vision.', { foils: ['vition', 'vizhun'] }],
    ['pic *ture', '🖼️', 'I drew a picture of a cat.', { foils: ['picher', 'pikture'] }],
    ['na *ture', '🌿', 'We went on a nature walk.'],
  ],
  3: [
    ['revi *sion', '📝', 'I do my revision before the test.'],
    ['man *sion', '🏰', 'The king lives in a big mansion.'],
  ],
});

/* ------------------------------------------------------------------ could / would / should */

const OULD = group('ould', {
  1: [
    ['c *oul d', '🤔', 'Could you help me, please?', { foils: ['cood', 'cud'] }],
    ['w *oul d', '🙋', 'Would you like a drink?', { foils: ['wood', 'wud'] }],
    ['sh *oul d', '👍', 'You should brush your teeth.', { foils: ['shood', 'shud'] }],
  ],
});

/* ------------------------------------------------------------------ -ed and other endings */

const ED = group('ed', {
  2: [
    ['jump *ed=t', '🦘', 'The kangaroo jumped high.', { foils: ['jumpt', 'jumpd'] }],
    ['kiss *ed=t', '😘', 'Mum kissed me goodnight.', { foils: ['kist'] }],
    ['sneez *ed=d', '🤧', 'My sister sneezed in the dust.', { foils: ['sneezd'] }],
    ['trapp *ed=t', '🪤', 'The mouse was trapped.', { foils: ['trapt'] }],
    ['twist *ed=id', '🥨', 'The pretzel is twisted.', { foils: ['twistid'] }],
    ['spr *ay ed', '🧯', 'He sprayed the plants with water.'],
    ['hand *ful', '✋', 'I ate a handful of nuts.', { foils: ['handfull'] }],
    ['help *less', '🐣', 'A baby bird is helpless.'],
  ],
  3: [
    ['expect *ed=id', '📬', 'Gran expected a letter.', { syl: 'ex pect ed' }],
    ['quizz *ed=d', '❔', 'Dad quizzed us on spelling.'],
  ],
});

/* ------------------------------------------------------------------ ir / er / ur / ear */

const ER = group('er', {
  1: [
    ['b *ir d', '🐦', 'A little bird is singing.', { foils: ['berd', 'burd'] }],
    ['sh *ir t', '👕', 'I have a new shirt.', { foils: ['shert', 'shurt'] }],
    ['sk *ir t', '👗', 'She wore a long skirt.', { foils: ['skert', 'skurt'] }],
    ['th *ir d', '🥉', 'I came third in the race.', { foils: ['therd', 'thurd'] }],
    ['g *ir l', '👧', 'The girl is reading a book.', { foils: ['gerl', 'gurl'] }],
    ['st *ir', '🥄', 'Stir the soup with a spoon.', { foils: ['ster', 'stur'] }],
    ['f *ir st', '🥇', 'I was first in the line.', { foils: ['ferst', 'furst'] }],
    ['n *ur se', '👩‍⚕️', 'The nurse helped me.', { foils: ['nerse', 'nirse'] }],
    ['h *ur t', '🤕', 'I hurt my knee.', { foils: ['hirt', 'hert'] }],
    ['t *ur n', '↩️', 'Turn left at the shop.', { foils: ['tirn', 'tern'] }],
    ['c *ur l', '🌀', 'Her hair has a curl.', { foils: ['cirl', 'kerl'] }],
    ['p *ur se', '👛', 'Gran has a red purse.', { foils: ['perse', 'pirse'] }],
    ['ch *ur ch', '⛪', 'The church has a tall tower.', { foils: ['chirch', 'cherch'] }],
    ['*ear th', '🌍', 'We live on planet Earth.', { foils: ['erth', 'urth'] }],
    ['l *ear n', '🎓', 'I learn new words every day.', { foils: ['lern', 'lurn'] }],
    ['h *er', '👩', 'I gave her a hug.', { foils: ['hur'] }],
    ['f *er n', '🌿', 'A fern grows in the shade.'],
    ['p *er ch', '🐦', 'The bird sat on its perch.', { foils: ['pirch'] }],
  ],
  2: [
    ['b *ir thd *ay', '🎂', 'Happy birthday to you!', { foils: ['berthday', 'burthday'] }],
    ['th *ir ty', '3️⃣', 'There are thirty days in June.', { foils: ['therty', 'thurty'] }],
    ['th *ir sty', '🥤', 'I am thirsty after running.'],
    ['th *ir t *ee n', '🔢', 'Thirteen comes after twelve.'],
    ['Th *ur sd *ay', '📅', 'We have swimming on Thursday.', { foils: ['Thirsday', 'Thersday'] }],
    ['p *ur ple', '🍇', 'Grapes can be purple.', { foils: ['perple', 'pirple'] }],
    ['t *ur tle', '🐢', 'The turtle walks slowly.', { foils: ['tertle', 'tirtle'] }],
    ['sist *er', '👭', 'My sister is funny.', { foils: ['sistur', 'sistir'] }],
    ['hamm *er', '🔨', 'Hit the nail with a hammer.', { foils: ['hammur'] }],
    ['wint *er', '❄️', 'It snows in winter.', { foils: ['wintur'] }],
    ['butt *er', '🧈', 'Spread butter on the toast.'],
    ['silv *er', '🥈', 'She has a silver ring.'],
    ['t *ea=ee ch *er', '👩‍🏫', 'My teacher reads us stories.', { foils: ['teechur'] }],
    ['*ear ly', '🌅', 'I wake up early.', { foils: ['erly', 'urly'] }],
    ['m *er m *ai d', '🧜', 'The mermaid has a shiny tail.'],
    ['songb *ir d', '🎶', 'A songbird sang on the branch.'],
    ['blackb *ir d', '🐦‍⬛', 'A blackbird is in the garden.'],
  ],
  3: [
    ['handk *er ch *ie f', '🤧', 'Wipe your nose with a handkerchief.', { syl: 'hand ker chief', foils: ['hankerchief', 'handkirchief'] }],
    ['butt *er fl *y=eye', '🦋', 'A butterfly landed on my hand.', { syl: 'but ter fly' }],
    ['s *ur pr *i s ^e', '🎉', 'We had a surprise party.', { foils: ['serprise', 'suprise'] }],
    ['thund *er st *or m', '⛈️', 'A thunderstorm is very loud.', { syl: 'thun der storm' }],
    ['b *ir dh *ou se', '🏡', 'We made a birdhouse.'],
  ],
});

/* ------------------------------------------------------------------ ar / or */

const AR = group('ar', {
  1: [
    ['c *ar', '🚗', 'Dad washed the car.'],
    ['f *ar m', '🚜', 'Cows live on the farm.'],
    ['p *ar k', '🛝', 'We play at the park.'],
    ['f *or k', '🍴', 'Eat with a fork.'],
    ['c *or n', '🌽', 'I like corn on the cob.'],
    ['h *or se', '🐴', 'The horse ran fast.'],
    ['b *or n', '🍼', 'The baby was born today.'],
    ['st *or m', '🌩️', 'The storm was very windy.'],
  ],
  2: [
    ['g *ar den', '🌻', 'We grow flowers in the garden.'],
    ['m *ar ket', '🧺', 'We buy fruit at the market.'],
    ['m *or ning', '🌄', 'Good morning, everyone!'],
    ['popc *or n', '🍿', 'We ate popcorn at the movie.'],
    ['*ar tist', '🎨', 'The artist paints a picture.'],
  ],
  3: [
    ['b *are f *oo t', '🦶', 'We walked barefoot on the sand.'],
    ['b *ar ny *ar d', '🐓', 'The hens live in the barnyard.'],
    ['c *or nf *ie ld', '🌾', 'The ball went into the cornfield.'],
  ],
});

/* ------------------------------------------------------------------ igh (and ie saying "eye") */

const IGH = group('igh', {
  1: [
    ['h *igh', '🪁', 'The kite flew up high.', { foils: ['hi', 'hie'] }],
    ['l *igh t', '💡', 'Turn on the light.', { foils: ['lite', 'liet'] }],
    ['f *igh t', '🤼', 'Cats sometimes fight.', { foils: ['fite'] }],
    ['s *igh t', '👀', 'The ship came into sight.'],
    ['n *igh t', '🌙', 'The stars shine at night.', { foils: ['nite'] }],
    ['r *igh t', '👉', 'Turn right at the corner.'],
    ['br *igh t', '☀️', 'The sun is very bright.'],
    ['t *igh t', '🪢', 'Tie your laces tight.'],
  ],
  2: [
    ['fr *igh ten', '👻', "Don't frighten the puppy!"],
    ['midn *igh t', '🕛', 'Owls hoot at midnight.'],
    ['sunl *igh t', '🌞', 'Plants need sunlight.'],
    ['t *igh tr *o p ^e', '🤸', 'The clown walks on a tightrope.'],
    ['neckt *ie', '👔', 'Dad wears a necktie to work.'],
  ],
  3: [
    ['l *igh tning', '🌩️', 'Lightning flashed in the sky.', { syl: 'light ning', foils: ['litening', 'lightening'] }],
    ['l *igh th *ou se', '🗼', 'The lighthouse shines at night.'],
    ['n *igh tg *ow n', '🥻', 'She put on her nightgown.'],
  ],
});

/* ------------------------------------------------------------------ ie saying "ee" */

const IE = group('ie', {
  1: [
    ['ch *ie f', '🪶', 'The chief has a tall hat.', { foils: ['cheef', 'cheaf'] }],
    ['th *ie f', '🦹', 'The thief ran away.', { foils: ['theef', 'theaf'] }],
    ['f *ie ld', '🌾', 'Cows eat grass in the field.', { foils: ['feeld', 'feald'] }],
    ['sh *ie ld', '🛡️', 'The knight held up his shield.', { foils: ['sheeld'] }],
    ['p *ie ce', '🧩', 'Can I have a piece of cake?'],
  ],
  2: [
    ['br *ie fc *a s ^e', '💼', 'The thief took the briefcase.'],
    ['windsh *ie ld', '🚗', 'Rain fell on the windshield.', { syl: 'wind shield' }],
    ['bel *ie ves', '🧚', 'Sally believes in fairies.'],
  ],
});

/* ------------------------------------------------------------------ ou / ow */

const OU = group('ou', {
  1: [
    ['cl *ou d', '☁️', 'A black cloud is in the sky.', { foils: ['clowd', 'clod'] }],
    ['l *ou d', '📣', 'The music is too loud.', { foils: ['lowd'] }],
    ['f *ou nd', '🔎', 'I found my lost watch.', { foils: ['fownd'] }],
    ['m *ou th', '👄', 'Open your mouth wide.', { foils: ['mowth'] }],
    ['s *ou th', '🧭', 'Birds fly south in winter.', { foils: ['sowth'] }],
    ['m *ou se', '🐁', 'A mouse ate the cheese.', { foils: ['mowse'] }],
    ['h *ou se', '🏠', 'My house has a red door.', { foils: ['howse'] }],
    ['c *ou nt', '🔢', 'Can you count to ten?', { foils: ['cownt'] }],
    ['s *ou nd', '🔊', 'What is that sound?'],
    ['fl *ou r', '🌾', 'We need flour to bake a cake.'],
    ['*ow l', '🦉', 'The owl hoots at night.', { foils: ['oul'] }],
    ['cr *ow d', '👥', 'A big crowd came to the market.', { foils: ['croud'] }],
    ['gr *ow l', '🐕', 'The dog started to growl.', { foils: ['groul'] }],
    ['fr *ow n', '😠', "Don't frown, smile!", { foils: ['froun'] }],
    ['t *ow n', '🏘️', 'We live in a small town.'],
    ['c *ow', '🐄', 'The cow says moo.'],
    ['d *ow n', '⬇️', 'Sit down, please.'],
  ],
  2: [
    ['fl *ow er', '🌼', 'She grew a tall yellow flower.', { foils: ['flouer'] }],
    ['t *ow el', '🛁', 'Dry yourself with a towel.', { foils: ['touel', 'towl'] }],
    ['all *ow', '🙆', 'We are not allowed to run inside.'],
    ['cl *ou dy', '🌥️', 'It is a cloudy day.', { foils: ['clowdy'] }],
    ['dr *ow sy', '😪', 'I feel drowsy at bedtime.', { foils: ['drousy'] }],
    ['c *ou nter', '🏪', 'Pay at the counter.', { foils: ['cownter'] }],
    ['th *ou sand', '🔟', 'A thousand has three zeros.', { foils: ['thowsand'] }],
    ['d *ow nhill', '⛷️', 'We ran downhill.', { syl: 'down hill' }],
    ['v *ow el', '🅰️', 'The letter a is a vowel.'],
  ],
  3: [
    ['pl *ay gr *ou nd', '🛝', 'We play on the playground.', { syl: 'play ground' }],
    ['*ou ts *i d ^e', '🌳', 'Let us play outside.'],
  ],
});

/* ------------------------------------------------------------------ aw / au */

const AW = group('aw', {
  1: [
    ['cl *aw', '🦅', 'The eagle has a sharp claw.', { foils: ['clor', 'clau'] }],
    ['str *aw', '🥤', 'Drink juice with a straw.', { foils: ['stror', 'strau'] }],
    ['sh *aw l', '🧣', 'Gran wears a warm shawl.', { foils: ['shaul'] }],
    ['s *aw', '🪚', 'I saw a rainbow.', { foils: ['sor'] }],
    ['p *aw', '🐾', 'The puppy hurt its paw.'],
    ['dr *aw', '✏️', 'I like to draw cats.'],
    ['y *aw n', '🥱', 'I yawn when I am sleepy.'],
    ['h *au nt', '👻', 'The ghost likes to haunt the house.', { foils: ['hawnt'] }],
    ['l *au nch', '🚀', 'Watch the rocket launch!', { foils: ['lawnch'] }],
  ],
  2: [
    ['s *aw dust', '🪵', 'The saw made lots of sawdust.', { syl: 'saw dust' }],
    ['jigs *aw', '🧩', 'Let us do a jigsaw puzzle.'],
    ['*aw ful', '🤢', 'The soup tasted awful.', { foils: ['auful', 'orful'] }],
    ['*Au gust', '🗓️', 'My birthday is in August.', { foils: ['Awgust'] }],
    ['*au ntie', '👩', 'My auntie baked cookies.'],
  ],
  3: [
    ['astron *au t', '👩‍🚀', 'The astronaut flew to the moon.', { syl: 'as tro naut', foils: ['astronawt'] }],
    ['str *aw berr *y=ee', '🍓', 'I ate a juicy strawberry.', { syl: 'straw ber ry' }],
  ],
});

/* ------------------------------------------------------------------ Magic E: a_e i_e o_e u_e */

const MAGIC = group('magic', {
  1: [
    ['c *a k ^e', '🎂', 'We baked a chocolate cake.'],
    ['sn *a k ^e', '🐍', 'The snake is long and green.'],
    ['g *a t ^e', '🚪', 'Shut the garden gate.'],
    ['b *i k ^e', '🚲', 'I can ride my bike.'],
    ['k *i t ^e', '🪁', 'Fly the kite in the wind.'],
    ['b *o n ^e', '🦴', 'The dog has a bone.'],
    ['r *o p ^e', '🪢', 'Pull the rope hard.'],
    ['h *o m ^e', '🏡', 'It is time to go home.'],
    ['c *u b ^e', '🧊', 'Put an ice cube in my drink.'],
    ['fl *u t ^e', '🪈', 'She plays the flute.'],
  ],
  2: [
    ['tromb *o n ^e', '🎺', 'He plays the trombone in the band.', { foils: ['trombon', 'trombown'] }],
    ['n *o t ^e b *oo k', '📓', 'Write it in your notebook.', { foils: ['notbook', 'nowtbook'] }],
    ['cupc *a k ^e', '🧁', 'I ate a pink cupcake.'],
    ['sunsh *i n ^e', '🌞', 'We played in the sunshine.'],
    ['beds *i d ^e', '🛏️', 'My lamp is on the bedside table.'],
  ],
});

/* ------------------------------------------------------------------ v5: everyday writing words (Sentence & Story Writing book) */

const WH = group('wh', {
  1: [
    ['*wh=h *o=oo', '🙋', 'Who is at the door?', {
      foils: ['hoo', 'hu'],
      coaching: {
        hoo: 'Who starts with w, h, and the /oo/ is just one o: w, h, o.',
        hu: 'Who is a question word. It starts with w, h: w, h, o.',
        how: 'That spells how! Who is w, h, o.',
      },
    }],
    ['*wh *y=eye', '🤔', 'Why is the baby crying?', {
      foils: ['wy', 'whi'],
      coaching: { wy: 'Why is a question word: w, h at the start. w, h, y.', whi: 'At the end of why, the /eye/ sound is y: w, h, y.' },
    }],
    ['*wh e n', '⏰', 'When is the party?', {
      foils: ['wen', 'wehn'],
      coaching: { wen: 'When is a question word, so it starts with w, h: w, h, e, n.' },
    }],
    ['*wh *ere=air', '🗺️', 'Where is my red kite?', {
      foils: ['wer', 'whear'],
      coaching: {
        wer: 'Where starts with w, h and ends with e, r, e: w, h, e, r, e.',
        wear: 'That is wear, like wear a coat! The question word is w, h, e, r, e.',
        were: 'That spells were! The question word where has an h: w, h, e, r, e.',
        whear: 'Where ends with e, r, e: w, h, e, r, e.',
      },
    }],
    ['*wh *a=o t', '❔', 'What is in the box?', {
      foils: ['wot', 'wat'],
      coaching: { wot: 'After w, use a! And add the h: w, h, a, t.', wat: 'What is a question word: w, h at the start. w, h, a, t.' },
    }],
    ['h *ow', '🧮', 'How old are you?', {
      foils: ['hou', 'whow'],
      coaching: { hou: 'At the end of how, the /ow/ is o, w: h, o, w.', whow: 'How is the odd one out. It starts with h, o, w.' },
    }],
    ['th *ere=air', '👉', 'There is a cat on the roof.', {
      foils: ['thare', 'ther'],
      coaching: {
        ther: 'There has where inside it! t, h, e, r, e.',
        thare: 'There ends like where: e, r, e. t, h, e, r, e.',
        their: 'That is their, like their dog. For a place, use t, h, e, r, e.',
      },
    }],
    ['th *eir=air', '🐕', 'The children love their dog.', {
      foils: ['thier', 'ther'],
      coaching: { thier: 'In their, e comes before i: t, h, e, i, r.', there: 'That is there, a place. Their dog uses t, h, e, i, r.' },
    }],
    ['th *ey=ay', '👫', 'They play together after school.', {
      foils: ['thay', 'thei'],
      coaching: { thay: 'The /ay/ in they is spelled e, y: t, h, e, y.', thei: 'They ends with e, y: t, h, e, y.' },
    }],
    ['w *ere=er', '🎒', 'We were late for school.', {
      foils: ['wer', 'wur'],
      coaching: { wer: 'Were has a quiet e at the end: w, e, r, e.', wur: 'Were is w, e, r, e.', where: 'That is the question word where! Were has no h: w, e, r, e.' },
    }],
  ],
});

const SIGHT = group('sight', {
  1: [
    ['s *ch=k *oo l', '🏫', 'I go to school by bus.', {
      foils: ['sdool', 'scool', 'skool'],
      coaching: {
        sdool: 'After s, c and h team up to say /k/ in school: s, c, h, o, o, l.',
        sclool: 'After s, c and h team up to say /k/ in school: s, c, h, o, o, l.',
        scool: 'Don’t forget the h! s, c, h, o, o, l.',
        skool: 'The /k/ in school is c, h: s, c, h, o, o, l.',
        shool: 'The /k/ in school is c, h: s, c, h, o, o, l.',
      },
    }],
    ['c *o=u me', '🏃', 'Come and play with me.', {
      foils: ['com', 'cume'],
      coaching: { cume: 'The /u/ in come is a sneaky o: c, o, m, e.', com: 'Don’t forget the quiet e at the end: c, o, m, e.' },
    }],
    ['v *e r *y=ee', '💯', 'The grass is very long.', {
      foils: ['vary', 'vere'],
      coaching: { vary: 'Very starts with v, e: v, e, r, y.', vere: 'The /ee/ at the end of very is y: v, e, r, y.', verry: 'Very has just one r: v, e, r, y.' },
    }],
    ['m *a=e n *y=ee', '🍪', 'I have many cookies.', {
      foils: ['meny', 'mene'],
      coaching: { meny: 'The /e/ in many is a sneaky a: m, a, n, y.', mene: 'Many is m, a, n, y.' },
    }],
    ['in t *o=oo', '🏊', 'Jump into the pool.', {
      foils: ['intoo', 'intu'],
      coaching: { intoo: 'Into is in + to: i, n, t, o.', intu: 'Into is in + to: i, n, t, o.' },
    }],
    ['un d *er', '🛏️', 'The cat is under the bed.', {
      foils: ['undur', 'unda'],
      coaching: { undur: 'The /er/ at the end of under is e, r: u, n, d, e, r.', unda: 'Under ends with e, r: u, n, d, e, r.' },
    }],
    ['gr a *ss', '🌿', 'The grass is green.', {
      foils: ['grss', 'gras'],
      coaching: {
        grss: 'Don’t forget a after g, r, and double s: g, r, a, s, s.',
        griss: 'Grass has the letter a after g, r: g, r, a, s, s.',
        gras: 'Grass ends with double s: g, r, a, s, s.',
      },
    }],
    ['bl a *ck', '⚫', 'My cat is black.', {
      foils: ['blcck', 'blak'],
      coaching: {
        blcck: 'Black has the letter a in the middle and ends with c, k: b, l, a, c, k.',
        block: 'Block is a toy! The colour is b, l, a, c, k.',
        blak: 'Black ends with c, k: b, l, a, c, k.',
        blac: 'Black ends with c, k: b, l, a, c, k.',
      },
    }],
    ['*str o ng', '💪', 'The bear is big and strong.', {
      foils: ['srong', 'stong'],
      coaching: { srong: 'Strong starts with s, t, r: s, t, r, o, n, g.', stong: 'Strong starts with s, t, r: s, t, r, o, n, g.', strog: 'Strong ends with n, g: s, t, r, o, n, g.' },
    }],
    ['p *a l', '🤝', 'Pip is my best pal.', {
      foils: ['pol', 'poy'],
      coaching: { poy: 'Pal is short and quick: p, a, l.', pol: 'The middle of pal is the letter a: p, a, l.', pall: 'Pal has just one l: p, a, l.' },
    }],
  ],
  2: [
    ['be c *au se', '💡', 'I smile because I am happy.', {
      foils: ['becos', 'becuse'],
      coaching: {
        becos: 'Big Elephants Can Always Understand Small Elephants: b, e, c, a, u, s, e.',
        becuse: 'Because has a, u in the middle: b, e, c, a, u, s, e.',
        becaus: 'Don’t forget the e at the end: b, e, c, a, u, s, e.',
        bicos: 'Big Elephants Can Always Understand Small Elephants: b, e, c, a, u, s, e.',
      },
    }],
    ['fr *ie=e nd', '👭', 'My friend sits next to me.', {
      foils: ['frend', 'freind'],
      coaching: { frend: 'Friend has a sneaky i: f, r, i, e, n, d.', freind: 'i before e in friend: f, r, i, e, n, d.', frind: 'Friend has i, e in the middle: f, r, i, e, n, d.' },
    }],
    ['c *o=u m ing', '🚌', 'The bus is coming.', {
      foils: ['comming', 'comeing'],
      coaching: {
        comino: 'Coming ends with i, n, g: c, o, m, i, n, g.',
        comming: 'Coming has just one m: c, o, m, i, n, g.',
        comeing: 'Drop the quiet e before i, n, g: c, o, m, i, n, g.',
      },
    }],
    ['to g e th *er', '👨‍👩‍👧', 'We play together.', {
      syl: 'to geth er',
      foils: ['togever', 'togather'],
      coaching: { togever: 'Together has t, h in the middle: t, o, g, e, t, h, e, r.', togather: 'Together is to + get + her: t, o, g, e, t, h, e, r.' },
    }],
    ['c a *rr ot', '🥕', 'The rabbit ate a carrot.', {
      syl: 'car rot',
      foils: ['carot', 'carrit'],
      coaching: { carot: 'Carrot has double r: c, a, r, r, o, t.', carrit: 'Carrot ends with o, t: c, a, r, r, o, t.' },
    }],
    ['m *ai l box', '📮', 'I put the letter into the mailbox.', {
      syl: 'mail box',
      foils: ['malebox', 'maylbox'],
      coaching: { malebox: 'The /ay/ in mailbox is a, i: m, a, i, l, b, o, x.' },
    }],
    ['a sl *ee p', '😴', 'The baby is asleep.', {
      foils: ['asleap', 'asleeep'],
      coaching: { asleap: 'Asleep has double e, like sleep: a, s, l, e, e, p.' },
    }],
    ['*e=ee ve ning', '🌙', 'In the evening we read a book.', {
      syl: 'eve ning',
      foils: ['eavning', 'evning'],
      coaching: { evning: 'Evening has an e between v and n: e, v, e, n, i, n, g.' },
    }],
    ['gr a nd p *a=ar', '👴', 'Grandpa cuts the grass.', {
      syl: 'grand pa',
      foils: ['granpa', 'grandpar'],
      coaching: { granpa: 'Grandpa has grand inside: g, r, a, n, d, p, a.', grandpar: 'Grandpa ends with just a: g, r, a, n, d, p, a.' },
    }],
    ['tra *ff ic', '🚦', 'We are stuck in traffic.', {
      syl: 'traf fic',
      foils: ['trafic', 'traffik'],
      coaching: { trafic: 'Traffic has double f: t, r, a, f, f, i, c.', traffik: 'Traffic ends with i, c: t, r, a, f, f, i, c.' },
    }],
  ],
});

/** Everyday writing words that belong to families she already knows. */
const EVERYDAY_EY = group('ey', {
  1: [
    ['ha pp *y', '😄', 'I am happy today.', { foils: ['hapy', 'happi'], coaching: { hapy: 'Happy has double p: h, a, p, p, y.', happi: 'The /ee/ at the end of happy is y: h, a, p, p, y.' } }],
    ['an gr *y', '😠', 'The angry bee buzzed.', { foils: ['angri', 'angrey'] }],
    ['sl ee p *y', '🥱', 'The sleepy cat is on the mat.', { foils: ['sleepi', 'slepy'] }],
    ['win d *y', '🌬️', 'In the morning it was windy.', { foils: ['windi', 'windey'] }],
    ['su nn *y', '☀️', 'It is a sunny day.', { foils: ['suny', 'sunni'], coaching: { suny: 'Sunny has double n: s, u, n, n, y.' } }],
    ['r ai n *y', '🌧️', 'It was rainy, so I took my umbrella.', { foils: ['rainey', 'rany'] }],
    ['sn ow *y', '❄️', 'It was snowy in the evening.', { foils: ['snowey', 'snoy'] }],
  ],
  2: [
    ['tro *ph=f *y', '🏆', 'Bob won a trophy.', { syl: 'tro phy', foils: ['trofy', 'trofey'], coaching: { trofy: 'The /f/ in trophy is p, h: t, r, o, p, h, y.' } }],
  ],
});

const EVERYDAY_ED = group('ed', {
  1: [
    ['bark *ed=t', '🐶', 'The dog barked at the mailbox.', { foils: ['barkt', 'barkd'] }],
    ['fill *ed=d', '🪣', 'I filled the bucket with water.', { foils: ['filld', 'fild'] }],
  ],
  2: [['ch ee r *ful', '😊', 'Grandma is always cheerful.', { syl: 'cheer ful', foils: ['cheerfull', 'chearful'] }]],
});

const EVERYDAY_AR = group('ar', {
  1: [['sc *are d', '😱', 'The kitten was scared of the dog.', { foils: ['scaird', 'skared'] }]],
  2: [['h *or se back', '🐴', 'I rode on horseback.', { syl: 'horse back', foils: ['horsback', 'hawseback'] }]],
});

const EVERYDAY_ER = group('er', {
  2: [
    ['le tt *er', '💌', 'I wrote a letter to Grandpa.', { syl: 'let ter', foils: ['leter', 'lettur'], coaching: { leter: 'Letter has double t: l, e, t, t, e, r.' } }],
    ['m *o=u th *er', '👩', 'My mother reads to me.', { syl: 'moth er', foils: ['muther', 'mothur'], coaching: { muther: 'The /u/ in mother is a sneaky o: m, o, t, h, e, r.' } }],
    ['f *a=ar th *er', '👨', 'My father is tall.', { syl: 'fa ther', foils: ['fathur', 'fether'] }],
  ],
});

const EVERYDAY_MAGIC = group('magic', {
  1: [['*wr=r *o t ^e', '✍️', 'I wrote my name.', { foils: ['rote', 'wrot'], coaching: { rote: 'Wrote starts with a quiet w: w, r, o, t, e.', wrot: 'Don’t forget the Magic E: w, r, o, t, e.' } }]],
  2: [['f *i r ^e pl *a c ^e', '🔥', 'We sat by the fireplace.', { syl: 'fire place', foils: ['firplace', 'fireplase'] }]],
  3: [['env e l *o p ^e', '✉️', 'Put the card in the envelope.', { syl: 'en ve lope', foils: ['envelop', 'envlope'] }]],
});

const EVERYDAY_EW = group('ew', {
  2: [['aft *er n *oo n', '🕒', 'In the afternoon we went to the park.', { syl: 'af ter noon', foils: ['afternon', 'aftenoon'] }]],
});

export const WORD_BANK: WordEntry[] = [
  ...OI, ...EA, ...ALL, ...EW, ...ILD, ...WA, ...WAR, ...OLD, ...EY, ...TION, ...OULD, ...ED,
  ...ER, ...AR, ...IGH, ...IE, ...OU, ...AW, ...MAGIC,
  ...WH, ...SIGHT, ...EVERYDAY_EY, ...EVERYDAY_ED, ...EVERYDAY_AR, ...EVERYDAY_ER, ...EVERYDAY_MAGIC, ...EVERYDAY_EW,
];

export const WORDS_BY_ID: Record<string, WordEntry> = Object.fromEntries(WORD_BANK.map((w) => [w.id, w]));

/** Bank words at one difficulty level. */
export function wordsAtLevel(level: Level): WordEntry[] {
  return WORD_BANK.filter((w) => w.level === level);
}

/** Other bank words with the same spelling pattern ("more words like this"). */
export function familyOf(entry: WordEntry): WordEntry[] {
  if (entry.pattern === 'custom') return [];
  return WORD_BANK.filter((w) => w.pattern === entry.pattern && w.id !== entry.id);
}

/** The 5 words from the class dictation that started this project. */
export const STARTER_WORDS = ['new', 'fall', 'child', 'head', 'coin'];
