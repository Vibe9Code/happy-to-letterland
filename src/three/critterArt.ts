import { drawModel } from '../data/models/draw';
import { CRITTER_BY_ID } from '../data/critters';

const pictures = new Map<string, string>();

/** A flat picture of a critter, drawn from its cube model. `dark` = only its shape (not met yet). */
export function critterPicture(id: string, dark = false): string {
  const key = `${id}${dark ? ':dark' : ''}`;
  let url = pictures.get(key);
  if (url) return url;
  const { boxes } = CRITTER_BY_ID[id];
  const SIZE = 220;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d')!;

  const pixels = drawModel(boxes, 0.26, SIZE);
  if (dark)
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = 58;
      pixels[i + 1] = 69;
      pixels[i + 2] = 96;
    }
  c.putImageData(new ImageData(pixels, SIZE, SIZE), 0, 0);
  url = canvas.toDataURL();
  pictures.set(key, url);
  return url;
}
