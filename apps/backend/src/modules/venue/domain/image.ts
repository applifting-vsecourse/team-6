export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PHOTO_MIN_WIDTH = 800;
export const PHOTO_MIN_HEIGHT = 600;

export type ImageInfo = {
  mimeType: 'image/png' | 'image/jpeg';
  width: number;
  height: number;
};

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

const readPng = (data: Buffer): ImageInfo | null =>
  data.length >= 24 && data.toString('latin1', 12, 16) === 'IHDR'
    ? {
        mimeType: 'image/png',
        width: data.readUInt32BE(16),
        height: data.readUInt32BE(20),
      }
    : null;

/** Walks the JPEG segments to the frame header (SOF), which holds the size. */
const readJpeg = (data: Buffer): ImageInfo | null => {
  let offset = 2;
  while (offset + 9 <= data.length) {
    if (data[offset] !== 0xff) return null;
    const marker = data[offset + 1];
    // Padding between segments.
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    // SOF0–SOF15, without DHT (C4), JPG (C8) and DAC (CC), which share the range.
    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      ![0xc4, 0xc8, 0xcc].includes(marker)
    ) {
      return {
        mimeType: 'image/jpeg',
        height: data.readUInt16BE(offset + 5),
        width: data.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + data.readUInt16BE(offset + 2);
  }
  return null;
};

/** The type and size a file really has, whatever its name or upload header says; null for anything but JPG and PNG. */
export const readImage = (data: Buffer): ImageInfo | null => {
  if (data.subarray(0, 8).equals(PNG_SIGNATURE)) return readPng(data);
  if (data.length > 2 && data[0] === 0xff && data[1] === 0xd8) {
    return readJpeg(data);
  }
  return null;
};
