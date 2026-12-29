import { ArgumentMetadata, HttpException } from '@nestjs/common';
import { PlaceIdPipe } from './place-id.pipe';

describe('PlaceIdPipe', () => {
  const metadata: ArgumentMetadata = { type: 'param', data: 'id' };
  const transform = (value: string): Promise<number> =>
    new PlaceIdPipe().transform(value, metadata);

  it.each([
    ['1', 1],
    ['2147483647', 2_147_483_647],
  ])('reads %s', async (value, id) => {
    await expect(transform(value)).resolves.toBe(id);
  });

  it.each([
    ['0', 404],
    ['-1', 404],
    ['2147483648', 404],
    ['abc', 400],
  ])('refuses %s with %i', async (value, status) => {
    const error: unknown = await transform(value).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(status);
  });
});
