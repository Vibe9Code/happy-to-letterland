/**
 * Content for the v5 sentence & story games (Phonics Land *Sentence & Story Writing* skills):
 * Sentence Bridge 3D (because / so / if, WH-questions, who + action), Sentence Police! (capitals,
 * finger spaces, . or ?), Story Director (1-2-3 order, title, star word) and Book Buddy's Idea Spark.
 * Names in sentences are made-up story characters only.
 */

/* ------------------------------------------------------------------ Sentence Bridge 3D */

export type BridgeKind = 'join' | 'question' | 'action';

export interface Bridge {
  kind: BridgeKind;
  /** Space-separated planks; [word] is a gap to fill (in order). Punctuation is its own plank: "it ." */
  text: string;
  /** Wrong planks offered beside the answers */
  decoys: string[];
  /** Question bridges: the answer the question is asking about */
  clue?: string;
}

const join = (text: string, ...decoys: string[]): Bridge => ({ kind: 'join', text, decoys });
const ask = (clue: string, text: string, ...decoys: string[]): Bridge => ({ kind: 'question', text, decoys, clue });
const act = (text: string, ...decoys: string[]): Bridge => ({ kind: 'action', text, decoys });

export const BRIDGES: Bridge[] = [
  // because · so · if (+ a missing word, like her workbook pp. 57–61)
  join('The grass is very [long] , [so] Grandpa cuts it .', 'short', 'because'),
  join('I am [happy] [because] I won a trophy .', 'angry', 'so'),
  join('It is rainy , [so] I take my umbrella .', 'because', 'if'),
  join('The cat is [sleepy] [because] it played all day .', 'noisy', 'so'),
  join('[If] it is sunny , we can go to the park .', 'So', 'Because'),
  join('You will get wet [if] you jump in a puddle .', 'so', 'because'),
  join('The dog barked , [so] Dad opened the door .', 'because', 'if'),
  join('I put on my coat [because] it was cold .', 'so', 'if'),
  join('My friend was sad , [so] I gave her a hug .', 'because', 'if'),
  join('We can build a snowman [if] it is snowy .', 'so', 'because'),
  join('Dad calls Mum [because] he misses her .', 'so', 'if'),
  join('The baby is [angry] [because] her toy fell .', 'happy', 'so'),
  join('It was [windy] , [so] my kite flew high .', 'sunny', 'because'),
  join('I wash my hands [because] they are dirty .', 'so', 'if'),
  join('The soup was hot , [so] I blew on it .', 'because', 'if'),
  join('The kitten was [scared] [because] the dog barked .', 'cheerful', 'so'),
  // WH-questions + ? (pp. 45–46): read the answer, build the question
  ask('Bob is happy because he won a trophy.', '[Why] is Bob happy [?]', 'Who', '.'),
  ask('Mum is at school.', '[Where] is Mum [?]', 'When', '.'),
  ask('Grandpa is seventy years old.', '[How] old is Grandpa [?]', 'Who', '.'),
  ask('The party is on Sunday.', '[When] is the party [?]', 'Where', '.'),
  ask('Pip is my best friend.', '[Who] is your best friend [?]', 'What', '.'),
  ask('I ate fruit for breakfast.', '[What] did you eat for breakfast [?]', 'Where', '.'),
  ask('The cat is under the bed.', '[Where] is the cat [?]', 'Why', '.'),
  ask('Biscuit is sleepy because he ran all day.', '[Why] is Biscuit sleepy [?]', 'When', '.'),
  ask('We go to the beach in the afternoon.', '[When] do we go to the beach [?]', 'Who', '.'),
  ask('Mochi is under the table.', '[Where] is Mochi [?]', 'How', '.'),
  // Who + action (pp. 16, 18, 32)
  act('[The frog] can jump into the pond .', 'The cake', 'The chair'),
  act('The dog [barked] at the mailbox .', 'melted', 'rained'),
  act('[The sun] is hot and bright .', 'The snow', 'The fish'),
  act('My father [wrote] a letter .', 'swam', 'melted'),
  act('[The cow] eats grass on the farm .', 'The car', 'The cup'),
  act('The kite [flew] high in the sky .', 'swam', 'cried'),
  act('[The ice cream] melted in the sun .', 'The rock', 'The chair'),
  act('The children [played] together in the park .', 'melted', 'barked'),
  act('[The baby] is sleepy and wants a nap .', 'The rock', 'The spoon'),
];

/** The spoken hint when she picks the wrong plank, keyed by the plank that was needed. */
export function bridgeHint(b: Bridge, needed: string): { show: string; say: string } {
  const n = needed.toLowerCase();
  const H: Record<string, string> = {
    so: 'So tells what happens next!',
    because: 'Because tells why!',
    if: 'If means maybe: only when it happens!',
    why: 'The answer says because, so we ask Why!',
    where: 'The answer tells a place, so we ask Where!',
    when: 'The answer tells a time, so we ask When!',
    who: 'The answer is a person, so we ask Who!',
    what: 'The answer is a thing, so we ask What!',
    how: 'The answer tells how old, so we ask How!',
    '?': 'An asking sentence ends with a question mark!',
    '.': 'A telling sentence ends with a full stop!',
  };
  if (H[n]) return { show: H[n], say: H[n] };
  if (b.kind === 'action') {
    const who = /^the /i.test(needed);
    const line = who ? 'Who or what can really do that? Read it again!' : 'Which action makes sense? Read it again!';
    return { show: line, say: line };
  }
  return { show: 'Which word makes sense? Read it again!', say: 'Which word makes sense? Read it again!' };
}

export interface ParsedBridge {
  /** Each plank: text, and the gap index if it is a gap */
  planks: { text: string; gap: number | null }[];
  answers: string[];
  /** Answers + decoys, shuffled by the game */
  choices: string[];
  wordCount: number;
}

export function parseBridge(b: Bridge): ParsedBridge {
  const planks: ParsedBridge['planks'] = [];
  const answers: string[] = [];
  const re = /\[([^\]]+)\]|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(b.text))) {
    if (m[1] !== undefined) {
      planks.push({ text: m[1], gap: answers.length });
      answers.push(m[1]);
    } else planks.push({ text: m[2], gap: null });
  }
  const wordCount = planks.filter((p) => /[a-z]/i.test(p.text)).reduce((n, p) => n + p.text.split(' ').length, 0);
  return { planks, answers, choices: [...new Set([...answers, ...b.decoys])], wordCount };
}

/** "The grass is very long, so Grandpa cuts it." — joins planks with proper spacing (gaps say `gapAs`). */
export function bridgeSentence(planks: { text: string; gap: number | null }[], gapAs?: string): string {
  return planks
    .map((p) => (p.gap !== null && gapAs !== undefined ? gapAs : p.text))
    .reduce((out, t) => (out === '' ? t : /^[.,?!]$/.test(t) ? out + t : `${out} ${t}`), '');
}

/* ------------------------------------------------------------------ Sentence Police! */

/**
 * The CORRECT sentence, marked with the Ink-Goblin's tricks:
 *   ~word   he shrank its capital (shown "in", fix → "In")       — start of a sentence or a name
 *   ^Word   he added a sneaky capital (shown "Is", fix → "is")
 *   a+b     he glued two words (shown "sleepycat", fix → "sleepy cat")
 *   [.] [?] he stole the end mark (always the last token)
 *   {name}  the child's own name (from this device's settings) — those sentences are skipped without one
 */
export const POLICE: string[] = [
  '~in the morning it was windy [.]',
  '~froddy ^Is a frog [.]',
  'Tom ^SWIMS in the pool [.]',
  'A sleepy+cat is on the mat [.]',
  'The bear is big and ^Strong [.]',
  '~it ^Is coming to school [.]',
  'The grass is long, so Grandpa cuts+it [.]',
  'We are stuck in a traffic+jam [.]',
  '~where is my red kite [?]',
  '~why is the baby crying [?]',
  '~who ate my ^Cake [?]',
  '~when is the party [?]',
  '~how old is your dog [?]',
  '~what is in the mailbox [?]',
  '~bob won a big+trophy [.]',
  'My friend ~ben ^Is very happy [.]',
  'We went to the park on ~sunday [.]',
  'It was rainy in ~august [.]',
  'The dog+barked at the mailbox [.]',
  '~my mother wrote a ^Letter [.]',
  '~mia and I play+together [.]',
  '~is the soup ^Hot [?]',
  '~can a cow+jump over the moon [?]',
  'The sun is hot and the sky is ^Blue [.]',
  '~lily drew her+cat [.]',
  '~where are the ^Children [?]',
  'I am ^Happy because I won [.]',
  '~the kite flew up+high [.]',
  '~do you like ice+cream [?]',
  '~sam is my best+friend [.]',
  '~{name} can spell ^Very well [.]',
  '~{name} is a super+speller [.]',
];

export type TrickKind = 'shrunk' | 'sneaky' | 'glued';

export interface PoliceToken {
  /** What the goblin's sign shows now */
  shown: string;
  /** The fixed text (same as shown for honest words) */
  fixed: string;
  trick: TrickKind | null;
}

export interface PoliceRound {
  tokens: PoliceToken[];
  end: '.' | '?';
  /** The clean sentence, for speech */
  clean: string;
}

/** Turns a POLICE line into tokens. `name` is the child's first name (or '' — then {name} lines return null). */
export function parsePolice(line: string, name: string): PoliceRound | null {
  if (line.includes('{name}')) {
    const first = name.trim().split(/\s+/)[0] ?? '';
    if (!/^[a-z][a-z'-]*$/i.test(first)) return null;
    line = line.replace('{name}', first.toLowerCase());
  }
  const parts = line.trim().split(/\s+/);
  const endTok = parts.pop() ?? '[.]';
  const end = endTok === '[?]' ? '?' : '.';
  const tokens: PoliceToken[] = parts.map((p) => {
    if (p.startsWith('~')) {
      const w = p.slice(1);
      return { shown: w, fixed: w[0].toUpperCase() + w.slice(1), trick: 'shrunk' };
    }
    if (p.startsWith('^')) {
      const w = p.slice(1);
      return { shown: w, fixed: w.toLowerCase(), trick: 'sneaky' };
    }
    if (p.includes('+')) return { shown: p.replace('+', ''), fixed: p.replace('+', ' '), trick: 'glued' };
    return { shown: p, fixed: p, trick: null };
  });
  const clean = `${tokens.map((t) => t.fixed).join(' ')}${end}`;
  return { tokens, end, clean };
}

/* ------------------------------------------------------------------ Story Director */

export interface Panel {
  emoji: string;
  text: string;
}

export interface Story {
  kind: 'story' | 'weather';
  /** In the right order: Beginning → Middle → End (or Morning → Afternoon → Evening) */
  panels: [Panel, Panel, Panel];
  /** [right title, wrong title] */
  titles: [string, string];
  /** Bank word id she spells from memory; it appears in one of the panels */
  star: string;
}

const story = (panels: [Panel, Panel, Panel], titles: [string, string], star: string): Story => ({ kind: 'story', panels, titles, star });
const weather = (panels: [Panel, Panel, Panel], titles: [string, string], star: string): Story => ({ kind: 'weather', panels, titles, star });
const p = (emoji: string, text: string): Panel => ({ emoji, text });

export const STORIES: Story[] = [
  story([p('🐱⚽', 'The cat plays with a ball.'), p('😺💤', 'The cat is very sleepy.'), p('🛏️🐱', 'The cat sleeps on the bed.')], ['A Sleepy Cat', 'A Loud Rocket'], 'sleepy'),
  story([p('🎒', 'I pack my bag.'), p('🚶‍♀️🏫', 'I walk to school with Mum.'), p('👋😄', 'I say hello to my friend.')], ['My School Day', 'A Pirate Ship'], 'school'),
  story([p('✏️💌', 'I wrote a letter to Grandpa.'), p('📮', 'I put the letter into the mailbox.'), p('👴😊', 'Grandpa read it and smiled.')], ['A Letter for Grandpa', 'The Big Storm'], 'mailbox'),
  weather([p('🌬️🍃', 'In the morning it was windy.'), p('☀️😎', 'In the afternoon it was sunny.'), p('🌧️☂️', 'In the evening it was rainy.')], ['My Weather Diary', 'A Hungry Shark'], 'windy'),
  weather([p('❄️⛄', 'In the morning it was snowy.'), p('⛄👫', 'In the afternoon we played together.'), p('🔥🧦', 'In the evening we sat by the fireplace.')], ['A Snowy Day', 'A Hot Beach'], 'snowy'),
  story([p('🏃💨', 'Bob ran in a race.'), p('🏆', 'Bob won a trophy.'), p('😄🎉', 'Bob is happy because he won.')], ['Bob Wins a Race', 'A Sleepy Owl'], 'happy'),
  story([p('✈️👩', 'Mum went on a trip.'), p('📞👨', 'Dad calls Mum because he misses her.'), p('🏠🤗', 'Mum comes home and they hug.')], ['Mum Comes Home', 'A Muddy Pig'], 'because'),
  story([p('🌾', 'The grass is very long.'), p('👴✂️', 'Grandpa cuts the grass.'), p('🟩✨', 'Now the grass is short and neat.')], ['Grandpa and the Grass', 'A Rainy Night'], 'grass'),
  story([p('🐕🟫', 'The black dog jumped in the mud.'), p('🛁🫧', 'We gave the dog a bath.'), p('✨🐶', 'The dog is clean and happy.')], ['A Muddy Dog', 'The Moon Party'], 'black'),
  story([p('🐰🥕', 'A rabbit found a big carrot.'), p('💪😣', 'The rabbit pulled and pulled.'), p('🐭🎉', 'Her friend helped, and out it popped!')], ['The Big Carrot', 'A Space Robot'], 'friend'),
  story([p('🚜', 'We went to the farm.'), p('🐴', 'I rode on horseback.'), p('😊🌅', 'I felt cheerful all day.')], ['A Day at the Farm', 'The Ice Castle'], 'cheerful'),
  weather([p('🌧️', 'In the morning it was rainy.'), p('🌈', 'In the afternoon there was a rainbow.'), p('🌙✨', 'In the evening the sky was black and starry.')], ['Rain and Rainbows', 'A Lost Sock'], 'evening'),
];

export const STAGE_LABELS: Record<Story['kind'], [string, string, string]> = {
  story: ['Beginning', 'Middle', 'End'],
  weather: ['Morning', 'Afternoon', 'Evening'],
};

/* ------------------------------------------------------------------ Book Buddy: Silly Idea Spark */

export type SparkTab = 'because' | 'so' | 'if' | 'wh' | 'weather';

export interface Spark {
  /** Picture prompt */
  pic: string;
  /** Spoken + shown sentence STARTER (never a whole sentence to copy) */
  starter: string;
  /** Helper words she might want to spell */
  chips: string[];
}

export const SPARK_TABS: { id: SparkTab; label: string }[] = [
  { id: 'because', label: 'because' },
  { id: 'so', label: 'so' },
  { id: 'if', label: 'if' },
  { id: 'wh', label: 'WH ?' },
  { id: 'weather', label: '🌦️ Weather' },
];

export const SPARKS: Record<SparkTab, Spark[]> = {
  because: [
    { pic: '🐶🛁', starter: 'The muddy dog jumped in the bath because…', chips: ['muddy', 'because', 'clean'] },
    { pic: '👧😄', starter: 'I am happy today because…', chips: ['happy', 'because', 'friend'] },
    { pic: '🐱😴', starter: 'The cat is sleepy because…', chips: ['sleepy', 'because', 'played'] },
    { pic: '👶😢', starter: 'The baby is crying because…', chips: ['crying', 'because', 'hungry'] },
    { pic: '🦖🍕', starter: 'Chompy is angry because…', chips: ['angry', 'because', 'pizza'] },
  ],
  so: [
    { pic: '🌾✂️', starter: 'The grass is very long, so…', chips: ['grass', 'very', 'so'] },
    { pic: '🌧️☂️', starter: 'It is rainy, so…', chips: ['rainy', 'so', 'umbrella'] },
    { pic: '🥶🧣', starter: 'I was very cold, so…', chips: ['cold', 'so', 'coat'] },
    { pic: '🍪🙋', starter: 'Mum made many cookies, so…', chips: ['many', 'so', 'friend'] },
    { pic: '🐶🚪', starter: 'The dog barked, so…', chips: ['barked', 'so', 'door'] },
  ],
  if: [
    { pic: '☀️🏖️', starter: 'If it is sunny, we can…', chips: ['if', 'sunny', 'beach'] },
    { pic: '❄️⛄', starter: 'If it is snowy, I will…', chips: ['if', 'snowy', 'snowman'] },
    { pic: '🦄✨', starter: 'If I had a unicorn, I would…', chips: ['if', 'would', 'fly'] },
    { pic: '🐘🛁', starter: 'If an elephant sat in my bath…', chips: ['if', 'bath', 'water'] },
    { pic: '🍰🎂', starter: 'If I eat too much cake…', chips: ['if', 'cake', 'tummy'] },
  ],
  wh: [
    { pic: '🏆😄', starter: 'Why is Bob happy?  Bob is happy because…', chips: ['why', 'because', 'trophy'] },
    { pic: '🐱🛏️', starter: 'Where is the cat?  The cat is…', chips: ['where', 'under', 'bed'] },
    { pic: '🎂🎈', starter: 'When is the party?  The party is on…', chips: ['when', 'party', 'Sunday'] },
    { pic: '👴🎂', starter: 'How old is Grandpa?  Grandpa is…', chips: ['how', 'old', 'years'] },
    { pic: '👭', starter: 'Who is your best friend?  My best friend is…', chips: ['who', 'best', 'friend'] },
  ],
  weather: [
    { pic: '🌅🌬️', starter: 'In the morning it was…', chips: ['morning', 'windy', 'cloudy'] },
    { pic: '☀️😎', starter: 'In the afternoon it was…', chips: ['afternoon', 'sunny', 'hot'] },
    { pic: '🌙✨', starter: 'In the evening it was…', chips: ['evening', 'cool', 'starry'] },
    { pic: '🌧️🌈', starter: 'After the rain, I saw…', chips: ['rain', 'rainbow', 'puddle'] },
    { pic: '❄️🧤', starter: 'On a snowy day, I like to…', chips: ['snowy', 'gloves', 'play'] },
  ],
};
