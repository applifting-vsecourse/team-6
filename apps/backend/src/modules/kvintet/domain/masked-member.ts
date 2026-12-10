import { createHmac } from 'crypto';

/**
 * Stands in for a member's user id while the kvintet is FORMING. Keyed with the server secret, so
 * someone who knows a user id and the kvintet id still cannot tell whether that person is in it,
 * and different in every kvintet, so nobody can be followed from one to another.
 */
export const maskedMemberId = (
  secret: string,
  kvintetId: string,
  userId: string,
): string =>
  `anon-${createHmac('sha256', secret)
    .update(`member:${kvintetId}:${userId}`)
    .digest('hex')
    .slice(0, 12)}`;
