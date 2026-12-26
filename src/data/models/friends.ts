import type { FriendId } from '../friends';
import { CRITTERS_1 } from './critters1';
import { CRITTERS_2 } from './critters2';
import type { Box } from './kit';
import { PUPS } from './pups';

/** Everyone who walks about in Word Town. They look towards +z. */
export const critterBoxes = (id: string): Box[] => CRITTERS_1[id] ?? CRITTERS_2[id];
export const pupBoxes = (id: FriendId): Box[] => PUPS[id];
