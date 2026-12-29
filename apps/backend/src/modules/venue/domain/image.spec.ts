import { readImage } from './image';

const png = (width: number, height: number): Buffer => {
  const data = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(data);
  data.write('IHDR', 12, 'latin1');
  data.writeUInt32BE(width, 16);
  data.writeUInt32BE(height, 20);
  return data;
};

describe('readImage', () => {
  it('reads the size of a PNG', () => {
    expect(readImage(png(1200, 900))).toEqual({
      mimeType: 'image/png',
      width: 1200,
      height: 900,
    });
  });

  it('finds the size of a JPEG behind other segments', () => {
    const jpeg = Buffer.from([
      ...[0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x01, 0x02],
      ...[0xff, 0xc0, 0x00, 0x0b, 0x08, 0x03, 0x84, 0x04, 0xb0, 0x01, 0x00],
    ]);
    expect(readImage(jpeg)).toEqual({
      mimeType: 'image/jpeg',
      width: 1200,
      height: 900,
    });
  });

  it.each([
    ['an SVG', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')],
    ['an empty file', Buffer.alloc(0)],
    ['a cut-off PNG', png(1, 1).subarray(0, 12)],
    ['a cut-off JPEG', Buffer.from([0xff, 0xd8, 0xff])],
  ])('refuses %s', (_name, data) => {
    expect(readImage(data)).toBeNull();
  });
});
