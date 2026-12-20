import type { PatternId } from '../types';

/**
 * Silly or True? sentences (Phonics Decoded 6 & 7 sounds).
 * Markup: every word that has the target sound wraps its spelling of the sound in {braces}
 * ("cl{ou}d"). Two brace groups in one word = a split digraph (Magic E) and get a rainbow arch:
 * "b{o}n{e}". Every word with the sound must be marked — she taps them all to unlock the question.
 */
export interface SillySentence {
  text: string;
  pattern: PatternId;
  /** Shown on the highlighter tag, e.g. "/ow/ ou · ow" */
  sound: string;
  /** TTS-safe name of the sound (never an isolated letter group) */
  soundSay: string;
  /** true = it could really happen */
  answer: boolean;
  /** Gag shown after the verdict */
  gag: string;
}

const S = (pattern: PatternId, sound: string, soundSay: string) => (text: string, answer: boolean, gag: string): SillySentence => ({
  text,
  pattern,
  sound,
  soundSay,
  answer,
  gag,
});

const ou = S('ou', '/ow/ ou · ow', 'ow, like in cloud');
const oi = S('oi', '/oi/ oi · oy', 'oy, like in coin');
const ea = S('ea', '/e/ ea', 'short e, like in bread');
const ew = S('ew', '/oo/ oo · ue · ew · ui', 'oo, like in moon');
const all = S('all', '/aw/ all', 'all, like in ball');
const er = S('er', '/er/ ir · er · ur', 'er, like in bird');
const ar = S('ar', '/ar/ ar', 'ar, like in car');
const igh = S('igh', '/eye/ igh · ie', 'eye, like in light');
const aw = S('aw', '/aw/ aw · au', 'aw, like in claw');
const wa = S('wa', 'wa says /wo/', 'w a, like in wash');
const tion = S('tion', '/shun/ tion', 'shun, like in station');
const ey = S('ey', '/ee/ ey', 'ee, like in monkey');
const magic = S('magic', 'Magic E a⌒e · i⌒e · o⌒e · u⌒e', 'magic e');
const old = S('old', '/ohld/ old · /eyeld/ ild', 'old, like in cold');

export const SENTENCES: SillySentence[] = [
  // ou · ow
  ou('A br{ow}n c{ow} sat on a cl{ou}d.', false, '🐄☁️'),
  ou('The m{ou}se ran ar{ou}nd the h{ou}se.', true, '🐭🏠'),
  ou('A cl{ow}n can sh{ou}t very l{ou}d.', true, '🤡📢'),
  ou('An {ow}l wore a cr{ow}n in the sh{ow}er.', false, '🦉👑🚿'),
  ou('My dog can c{ou}nt up past a th{ou}sand.', false, '🐶🔢'),
  // oi · oy
  oi('A b{oy} can b{oi}l an egg.', true, '👦🥚'),
  oi('The t{oy} robot ate a c{oi}n for lunch.', false, '🤖🪙'),
  oi('S{oi}l is good for plants.', true, '🌱'),
  oi('A n{oi}sy b{oy} can j{oi}n in the fun.', true, '👦🎉'),
  oi('A fish can enj{oy} a swim in {oi}l.', false, '🐟🛢️'),
  // ea /e/
  ea('I put jam on my br{ea}d.', true, '🍞🍓'),
  ea('A duck wore a h{ea}dband made of f{ea}thers.', false, '🦆🪶'),
  ea('The w{ea}ther is wet and rainy today.', true, '🌧️'),
  ea('A frog had br{ea}kfast on top of my h{ea}d.', false, '🥞🐸'),
  ea('An elephant is as light as a f{ea}ther.', false, '🐘🪶'),
  // oo · ue · ew · ui
  ew('A cow fl{ew} over the m{oo}n.', false, '🐄🌙'),
  ew('We drink j{ui}ce at lunch.', true, '🧃'),
  ew('The gl{ue} is n{ew} and bl{ue}.', true, '🧴💙'),
  ew('A g{oo}se ate my b{oo}t and my fr{ui}t.', false, '🪿👢'),
  // all
  all('A b{all} is t{all}er than a w{all}.', false, '⚽🧱'),
  all('Hold on and do not f{all} off the w{all}.', true, '🧱😮'),
  all('A sm{all} cat can c{all} a taxi.', false, '🐱🚕'),
  // ir · er · ur
  er('A b{ir}d can sing in a tree.', true, '🐦🌳'),
  er('My sist{er} has a p{ur}ple sk{ir}t.', true, '👗💜'),
  er('A t{ur}tle can run fast{er} than a jet.', false, '🐢✈️'),
  er('A f{er}n can wear a sh{ir}t on Th{ur}sday.', false, '🌿👕'),
  // ar
  ar('A sh{ar}k can drive a c{ar}.', false, '🦈🚗'),
  ar('St{ar}s come out when it is d{ar}k.', true, '⭐🌙'),
  ar('A f{ar}m has a big b{ar}n.', true, '🚜'),
  // igh · ie
  igh('The moon is br{igh}t at n{igh}t.', true, '🌙✨'),
  igh('The l{igh}t is so br{igh}t it can t{ie} a shoe.', false, '💡👟'),
  igh('We ate apple p{ie} at lunch.', true, '🥧'),
  // aw · au
  aw('A cat has a sharp cl{aw}.', true, '🐱'),
  aw('We can dr{aw} a picture in {Au}gust.', true, '🖍️'),
  aw('A pr{aw}n can y{aw}n and sing.', false, '🦐🥱'),
  // wa
  wa('We {wa}sh our hands with soap and {wa}ter.', true, '🧼💧'),
  wa('A s{wa}n can {wa}tch TV.', false, '🦢📺'),
  wa('A {wa}sp is a {wa}nd for a fairy.', false, '🐝🪄'),
  // tion
  tion('The train is at the sta{tion}.', true, '🚂'),
  tion('My cat did addi{tion} at the train sta{tion}.', false, '🐱➕'),
  // ey
  ey('A monk{ey} ate the hon{ey} on the k{ey}.', false, '🐒🍯🔑'),
  ey('The donk{ey} can go up the vall{ey}.', true, '🫏⛰️'),
  // Magic E
  magic('A sn{a}k{e} {a}t{e} a c{a}k{e}.', false, '🐍🎂'),
  magic('I l{i}k{e} to r{i}d{e} my b{i}k{e}.', true, '🚲'),
  magic('A dog can d{i}v{e} in a t{u}b{e}.', false, '🐶🧪'),
  magic('A b{o}n{e} is in my n{o}s{e}.', false, '🦴👃'),
  magic('Dad w{o}k{e} up and had a gr{a}p{e}.', true, '🍇'),
  // old · ild
  old('A ch{i}ld can h{o}ld a puppy.', true, '🧒🐶'),
  old('The c{o}ld snow made my nose g{o}ld.', false, '🥶🟨'),
  old('W{i}ld bears can f{o}ld a towel.', false, '🐻🧺'),
];
