import { createHmac, timingSafeEqual } from 'crypto';
import { UNIVERSITY_DOMAINS } from './university-domains';

export type StudentState = 'none' | 'verified' | 'expired';

export type StudentStatus = {
  status: StudentState;
  /** The listed university domain the address belonged to, e.g. `cuni.cz`. */
  domain: string | null;
  verifiedUntil: Date | null;
};

export type StudentVerification = { domain: string; verifiedAt: Date };

/** Lower-cased, trimmed, `+tag` removed: `Jan+x@Student.CUNI.cz` and `jan@student.cuni.cz` are one address. */
export const normalizeEmail = (email: string): string => {
  const [local, domain] = email.trim().toLowerCase().split('@');
  return `${local.split('+')[0]}@${domain}`;
};

/** The listed university domain an address belongs to (itself or a subdomain of it), or null. */
export const universityDomainOf = (email: string): string | null => {
  const host = normalizeEmail(email).split('@')[1];
  if (!host) return null;
  return (
    UNIVERSITY_DOMAINS.find((d) => host === d || host.endsWith(`.${d}`)) ?? null
  );
};

/** A verification counts for one year; derived when read, never by a job (ARCHITECTURE §1). */
export const studentStatus = (
  verification: StudentVerification | null,
  now: Date,
): StudentStatus => {
  if (!verification)
    return { status: 'none', domain: null, verifiedUntil: null };
  const verifiedUntil = new Date(verification.verifiedAt);
  verifiedUntil.setUTCFullYear(verifiedUntil.getUTCFullYear() + 1);
  return {
    status: verifiedUntil > now ? 'verified' : 'expired',
    domain: verification.domain,
    verifiedUntil,
  };
};

/** Verifications newer than this still count: `studentStatus` turned around, for counting in the database. */
export const verifiedSince = (now: Date): Date => {
  const since = new Date(now);
  since.setUTCFullYear(since.getUTCFullYear() - 1);
  return since;
};

// Keyed so the database alone cannot tell which address verified an account (principle 4).
export const studentEmailHash = (secret: string, email: string): string =>
  createHmac('sha256', secret)
    .update(`student-email:${normalizeEmail(email)}`)
    .digest('hex');

export const studentCodeHash = (
  secret: string,
  userId: string,
  code: string,
): string =>
  createHmac('sha256', secret)
    .update(`student-code:${userId}:${code}`)
    .digest('hex');

export const sameHash = (a: string, b: string): boolean =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
