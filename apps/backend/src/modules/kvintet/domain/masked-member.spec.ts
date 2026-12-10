import { createHmac } from 'crypto';
import { maskedMemberId } from './masked-member';

describe('maskedMemberId', () => {
  it('is stable for a person in a kvintet', () => {
    expect(maskedMemberId('secret', 'k1', 'u1')).toMatch(/^anon-[0-9a-f]{12}$/);
    expect(maskedMemberId('secret', 'k1', 'u1')).toBe(
      maskedMemberId('secret', 'k1', 'u1'),
    );
  });

  it('differs between people, kvintets and secrets', () => {
    const tokens = [
      maskedMemberId('secret', 'k1', 'u1'),
      maskedMemberId('secret', 'k1', 'u2'),
      maskedMemberId('secret', 'k2', 'u1'),
      maskedMemberId('other', 'k1', 'u1'),
    ];

    expect(new Set(tokens).size).toBe(tokens.length);
  });

  it('cannot be recomputed from the ids a client has', () => {
    const guess = createHmac('sha256', 'k1').update('u1').digest('hex');

    expect(maskedMemberId('secret', 'k1', 'u1')).not.toBe(
      `anon-${guess.slice(0, 12)}`,
    );
  });
});
