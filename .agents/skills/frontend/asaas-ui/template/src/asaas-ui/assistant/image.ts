/**
 * Photos for the assistant: shrunk in the browser before they are sent, so a phone camera's
 * 5-10 MB picture goes up as a JPEG of about 1568 px (the size vision models read best) and well under 1.5 MB.
 */

const MAX_EDGE = 1568;
const MAX_BYTES = 1_200_000;
const THUMB_EDGE = 240;

export interface PreparedImage {
  /** The JPEG data URL sent with the question. */
  full: string;
  /** A small copy shown in the chat; kept with the conversation in this tab only. */
  thumb: string;
}

const dataUrlBytes = (url: string) => Math.ceil(((url.length - url.indexOf(',') - 1) * 3) / 4);

async function decode(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      // Fall through to <img>, which some browsers decode more formats with.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function draw(source: ImageBitmap | HTMLImageElement, edge: number, quality: number): string {
  const width = 'naturalWidth' in source ? source.naturalWidth : source.width;
  const height = 'naturalHeight' in source ? source.naturalHeight : source.height;
  const scale = Math.min(1, edge / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas');
  // White under transparent PNGs, which JPEG would otherwise turn black.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

/** Throws when the file is not a picture the browser can read (the caller shows a message). */
export async function prepareImage(file: Blob): Promise<PreparedImage> {
  if (!file.type.startsWith('image/')) throw new Error('not an image');
  const source = await decode(file);
  try {
    let edge = MAX_EDGE;
    let quality = 0.85;
    let full = draw(source, edge, quality);
    // Very detailed photos: lower the quality first, then the size, until it fits.
    while (dataUrlBytes(full) > MAX_BYTES && edge > 600) {
      if (quality > 0.6) quality -= 0.1;
      else edge = Math.round(edge * 0.8);
      full = draw(source, edge, quality);
    }
    return { full, thumb: draw(source, THUMB_EDGE, 0.7) };
  } finally {
    if ('close' in source) source.close();
  }
}
