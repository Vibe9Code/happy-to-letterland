import { box, person, PINK, RED, type Model } from './kit';

export const SET_1: Record<string, Model> = {
  child: {
    kind: 'animal',
    emoji: '🧒',
    boxes: [...person({ child: true, arms: 'up', top: RED, hair: '#6b4224' }), box(0, 8.6, 0.4, 2, 0.7, 2, PINK)],
  },
};
