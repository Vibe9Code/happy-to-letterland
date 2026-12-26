import { FRIENDS, type FriendId } from '../friends';
import { INK, BLUE, box, pair, eyes, legs, type Box } from './kit';

/** The friends as little cube pals (one of them strolls around the town). */
function cubePal(id: FriendId): Box[] {
  const f = FRIENDS[id];
  const fur = f.fur ?? '#ffb3c7';
  const ear = f.ear ?? '#ff7fa8';
  return [
    ...legs(1.3, 1.2, 1.4, ear, 1.2),
    box(0, 1.4, -0.4, 4, 2.6, 4, fur),
    box(0, 3.6, 0.8, 4.6, 4, 3.6, fur),
    box(0, 3.8, 2.8, 2.6, 1.6, 0.8, f.muzzle ?? '#ff9dbb'),
    box(0, 4.8, 3.3, 1, 0.7, 0.3, INK),
    ...eyes(0, 5.9, 2.7, 1.1),
    ...(f.ears === 'floppy' ? pair(2.7, 4.6, 0.8, 1.1, 3.2, 1.8, ear) : pair(1.6, 7.6, 0.8, 1.4, 1.8, 1.2, ear)),
    box(0, 3.3, 1, 4.8, 0.7, 3.8, f.scarf ?? BLUE),
    box(0, 3, -2.8, 0.8, 2.2, 0.8, ear),
  ];
}

export const PUPS: Record<FriendId, Box[]> = {
  biscuit: cubePal('biscuit'),
  pepper: cubePal('pepper'),
  mochi: cubePal('mochi'),
  pip: cubePal('pip'),
};
