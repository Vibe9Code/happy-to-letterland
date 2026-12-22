import type { Ref } from 'react';
import type { Secret } from '../data/town';
import type { PlacedThing, TownThing } from '../engine/townState';

/** What both town views (3D, and flat when there is no WebGL) can do. */
export interface TownViewHandle {
  /** A thing does its big trick */
  trick(uid: string): void;
  /** Two neighbours set off their surprise (`a` is the one that does it) */
  surprise(secret: Secret, a: string, b: string): void;
  turn(dir: -1 | 1): void;
}

export interface TownViewProps {
  ref: Ref<TownViewHandle>;
  /** Land size: 8, 10 or 12 */
  size: number;
  items: PlacedThing[];
  /** Ids of words she has learned */
  learned: Set<string>;
  night: boolean;
  /** Waiting for her to tap a free spot */
  placing: TownThing | null;
  selected: string | null;
  onCell: (x: number, z: number) => void;
  onThing: (uid: string) => void;
  onFriend: () => void;
  onGround: () => void;
}
