import { coverOf, DEFAULT_COVER } from './kvintet';

describe('coverOf', () => {
  it('is the first category', () => {
    expect(coverOf(['data-ai', 'business'])).toBe('data-ai');
  });

  it('falls back to a fixed scene when there is no category', () => {
    expect(coverOf([])).toBe(DEFAULT_COVER);
  });
});
