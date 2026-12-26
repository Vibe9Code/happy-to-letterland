import type { Ref } from 'react';
import type { Secret } from '../data/town';
import type { Cell } from '../engine/blocks';
import type { PlacedThing, Resident, TownThing } from '../engine/townState';

/** What both town views (3D, and flat when there is no WebGL) can do. */
export interface TownViewHandle {
  /** A thing does its big trick */
  trick(uid: string): void;
  /** Two neighbours set off their surprise (`a` is the one that does it) */
  surprise(secret: Secret, a: string, b: string): void;
  /** Fireworks: its word is learned */
  golden(uid: string): void;
  /** A critter is happy */
  dance(critter: string): void;
  turn(dir: -1 | 1): void;
  /** Move the view a little, in screen directions */
  nudge(right: number, forward: number): void;
  /** Come close to a cell for building, or null = see the whole land */
  look(cell: { x: number; z: number } | null): void;
  /** The cell in the middle of the view */
  middle(): { x: number; z: number };
}

/** What she touched while building. */
export type BuildTap =
  | { on: 'block'; block: Cell; next: Cell }
  | { on: 'ground'; next: Cell }
  | { on: 'ghost'; x: number; z: number }
  | { on: 'thing'; uid: string };

export interface TownViewProps {
  ref: Ref<TownViewHandle>;
  /** 0 = her town, 1 = Block Island */
  land: number;
  /** Land size: 8, 10 or 12 */
  size: number;
  /** Things on this land */
  items: PlacedThing[];
  /** Blocks on this land (engine/blocks) */
  grid: string;
  /** 👁 The roof is lifted: only the lowest levels are drawn */
  lifted: boolean;
  /** Ids of words she has learned */
  learned: Set<string>;
  /** Words whose cube letters wait in a present, so they do not give the spelling away */
  hidden: Set<string>;
  /** Things ready to be spelled again (uids) */
  shiny: Set<string>;
  night: boolean;
  /** Waiting for her to tap a free spot */
  placing: TownThing | null;
  building: boolean;
  /** Blueprint cells still to fill */
  ghost: (Cell & { ch: string })[];
  selected: string | null;
  /** Critters who live on this land */
  critters: Resident[];
  /** Critters who want to ask something (their ids) */
  asking: Set<string>;
  /** Footprints of the critter who might move in next */
  tracks: { x: number; z: number } | null;
  /** The light turns golden: it is almost bedtime */
  dusk: boolean;
  /** Everybody sleeps until tomorrow */
  asleep: boolean;
  /** The way to the other land is open */
  bridge: boolean;
  onCell: (x: number, z: number) => void;
  onThing: (uid: string) => void;
  onFriend: () => void;
  onGround: () => void;
  onBridge: () => void;
  onCritter: (id: string) => void;
  onTracks: () => void;
  onBuild: (tap: BuildTap) => void;
}
