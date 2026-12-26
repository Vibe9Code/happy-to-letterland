import { lookFor } from '../town';
import { drawModel } from './draw';

const SIZE = 192;
const pictures = new Map<string, string>();

/** A picture of the cube model a word turns into (kept once drawn). Cube letters show as a present while `hidden`. */
export function wordPicture(id: string, hidden = false): string {
  const { key, model } = lookFor(id, hidden);
  let url = pictures.get(key);
  if (url === undefined) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const pixels = drawModel(model.boxes, model.yaw ?? 0, SIZE);
    canvas.getContext('2d')!.putImageData(new ImageData(pixels, SIZE, SIZE), 0, 0);
    url = canvas.toDataURL();
    pictures.set(key, url);
  }
  return url;
}
