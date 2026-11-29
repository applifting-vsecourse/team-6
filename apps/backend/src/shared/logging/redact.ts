// Story #177: e-mail addresses never reach the logs, which are shared across the course.
// They are redacted once, where the process writes its output (`redactProcessOutput`, installed
// by main.ts), so no logger or console call has to remember to do it.

// A real address: RFC 5322 "atext" characters in the local part (so `o'brien@` and `a+b@` match in
// full), Unicode letters allowed (IDN domains, `jürgen@bücher.de`), and a dotted domain ending in a
// letters-only TLD. Deliberately not "anything around an @": stack traces contain package paths such
// as `@prisma+client@7.9.1_@types+react/node_modules/...` whose "domain" is a version number, which
// has no letters-only TLD and so is left alone.
const EMAIL =
  /[\p{L}\p{N}\p{M}._%+\-'!#$&*/=?^`{|}~]+@(?:[\p{L}\p{N}\p{M}-]+\.)+\p{L}{2,}(?![\p{L}\p{N}\p{M}-])/gu;

export const REDACTED_EMAIL = '[redacted-email]';

/**
 * A placeholder that says roughly who an e-mail went to without being the address: `j***@example.com`.
 * Enough to tell two sends apart in a log, not enough to find the person.
 */
export const maskEmail = (email: string): string => {
  const at = email.lastIndexOf('@');
  if (at < 1) return REDACTED_EMAIL;
  return `${email[0]}***@${email.slice(at + 1)}`;
};

// What `maskEmail` produces. It is not an address, so it stays readable in the output.
const MASKED = /^.\*\*\*@/u;

/** Replaces every e-mail address in the text. */
export const redactEmails = (text: string): string =>
  text.replace(EMAIL, (match) => (MASKED.test(match) ? match : REDACTED_EMAIL));

// Colour codes sit right against the text they colour, and would otherwise be read as part of an
// address (`ESC[32mjan@…`), so only what lies between them is redacted.
// eslint-disable-next-line no-control-regex
const ANSI_CODE = /(\u001b\[[0-9;]*m)/;

const redactChunk = (chunk: unknown): unknown => {
  const isBytes = chunk instanceof Uint8Array;
  if (typeof chunk !== 'string' && !isBytes) return chunk;
  const text = isBytes ? Buffer.from(chunk).toString('utf8') : chunk;
  // No "@", no address: skips the pattern for almost every line.
  if (!text.includes('@')) return chunk;
  const redacted = text.split(ANSI_CODE).map(redactEmails).join('');
  if (redacted === text) return chunk;
  return isBytes ? Buffer.from(redacted, 'utf8') : redacted;
};

type Output = Pick<NodeJS.WriteStream, 'write'>;

/**
 * Redacts everything written to the given streams, by default stdout and stderr: the Nest logger,
 * `console`, and libraries that log on their own (better-auth, the Resend SDK) all end up there.
 * Returns a function that undoes it.
 */
export const redactProcessOutput = (
  streams: Output[] = [process.stdout, process.stderr],
): (() => void) => {
  const restore = streams.map((stream) => {
    const original = stream.write;
    stream.write = ((chunk: unknown, ...rest: unknown[]): boolean =>
      Reflect.apply(original, stream, [
        redactChunk(chunk),
        ...rest,
      ]) as boolean) as Output['write'];
    return (): void => {
      stream.write = original;
    };
  });
  return () => restore.forEach((undo) => undo());
};
