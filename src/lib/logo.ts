/** Largest side of the stored logo in pixels — plenty for a 30mm print at 300dpi, small enough to keep the settings light */
const MAX_SIDE = 400;
/** Upper bound for the stored data URL (about 200 KB) */
const MAX_CHARS = 280_000;

/** Scales (w, h) down so the longer side is at most `max`, never up */
export function fitWithin(w: number, h: number, max: number): [number, number] {
  const k = Math.min(1, max / Math.max(w, h));
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
}

/** Reads an image file and returns it as a small PNG data URL (keeps transparency); throws a readable message when it cannot */
export async function fileToLogo(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file (PNG, JPG or SVG).');
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('This image could not be read.'); });
  for (const side of [MAX_SIDE, 300, 200, 120]) {
    const [w, h] = fitWithin(bitmap.width, bitmap.height, side);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h);
    const url = canvas.toDataURL('image/png');
    if (url.length <= MAX_CHARS) return url;
  }
  throw new Error('This image is too detailed — use a simpler logo.');
}
