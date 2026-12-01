import { Console } from 'node:console';
import { Writable } from 'node:stream';
import { Logger } from '@nestjs/common';
import { maskEmail, redactEmails, redactProcessOutput } from './redact';

describe('redactEmails', () => {
  it('replaces addresses wherever they appear', () => {
    expect(
      redactEmails('To: jan.novak+x@example.co.uk, cc <a@b.cz>; "c@d.io"'),
    ).toBe('To: [redacted-email], cc <[redacted-email]>; "[redacted-email]"');
  });

  it('leaves package paths and versions in stack traces alone', () => {
    const stack =
      'at async file:///x/node_modules/.pnpm/@prisma+client@7.9.1_@types+react@19.2.18/node_modules/better-auth/dist/a.mjs:221:12 ' +
      'at internalHandler (better-call@4.6.7/node_modules/better-call/src/endpoint.ts:648:20)';
    expect(redactEmails(stack)).toBe(stack);
  });

  it('still redacts an address next to a path or a version', () => {
    expect(
      redactEmails('failed for jan@example.com in better-call@4.6.7/x.ts'),
    ).toBe('failed for [redacted-email] in better-call@4.6.7/x.ts');
  });

  it('redacts addresses with special characters and non-ASCII letters in full', () => {
    expect(redactEmails("o'brien@example.com")).toBe('[redacted-email]');
    expect(redactEmails('a!b#c$d&e*f/g=h?i^j`k{l|m}n~o@example.com')).toBe(
      '[redacted-email]',
    );
    expect(redactEmails('jürgen@bücher.de wrote')).toBe(
      '[redacted-email] wrote',
    );
    expect(redactEmails('novák@příklad.cz')).toBe('[redacted-email]');
    expect(redactEmails('jan@xn--bcher-kva.de')).toBe('[redacted-email]');
  });

  it('leaves text without an address alone', () => {
    expect(redactEmails('Resend delivery failed (429)')).toBe(
      'Resend delivery failed (429)',
    );
  });
});

describe('maskEmail', () => {
  it('keeps the first letter and the domain, and nothing else', () => {
    expect(maskEmail('jan.novak@example.com')).toBe('j***@example.com');
  });

  it('does not echo something that is not an address', () => {
    expect(maskEmail('not-an-email')).toBe('[redacted-email]');
  });
});

describe('redactProcessOutput', () => {
  const capture = (): { stream: Writable; text: () => string } => {
    const chunks: string[] = [];
    const stream = new Writable({
      write(chunk, _encoding, done): void {
        chunks.push(String(chunk));
        done();
      },
    });
    return { stream, text: () => chunks.join('') };
  };

  afterEach(() => jest.restoreAllMocks());

  it('redacts what the Nest logger writes, with no help from the caller', () => {
    const written = jest.fn().mockReturnValue(true);
    jest.spyOn(process.stdout, 'write').mockImplementation(written);
    jest.spyOn(process.stderr, 'write').mockImplementation(written);
    const restore = redactProcessOutput();
    const logger = new Logger('Test');

    logger.log('signed up jan@example.com');
    logger.warn({ email: 'jan@example.com' });
    logger.error(new Error('Recipient rejected: jan@example.com'));
    restore();

    const output = written.mock.calls.map((call) => String(call[0])).join('');
    expect(output).toContain('signed up ');
    expect(output).toContain('[redacted-email]');
    expect(output).toContain('Recipient rejected: [redacted-email]');
    expect(output).not.toContain('jan@example.com');
  });

  it('redacts console calls, including objects and the cause of an error', () => {
    const out = capture();
    const err = capture();
    const restore = redactProcessOutput([out.stream, err.stream]);
    const log = new Console({ stdout: out.stream, stderr: err.stream });

    log.log('user', { email: 'jan@example.com' });
    log.error(
      Object.assign(new Error('send failed'), {
        cause: new Error('mailbox eva@example.com is full'),
      }),
    );
    restore();

    expect(out.text()).toContain('[redacted-email]');
    expect(err.text()).toContain('mailbox [redacted-email] is full');
    expect(out.text() + err.text()).not.toMatch(/(jan|eva)@example\.com/);
  });

  it('keeps colour codes intact around an address', () => {
    const out = capture();
    redactProcessOutput([out.stream]);

    out.stream.write('\u001b[32mjan@example.com\u001b[39m');

    expect(out.text()).toBe('\u001b[32m[redacted-email]\u001b[39m');
  });

  it('redacts bytes as well as strings', () => {
    const out = capture();
    redactProcessOutput([out.stream]);

    out.stream.write(Buffer.from('to jan@example.com\n'));

    expect(out.text()).toBe('to [redacted-email]\n');
  });

  it('leaves a masked recipient and a line without an address as they are', () => {
    const out = capture();
    redactProcessOutput([out.stream]);

    out.stream.write('failed for j***@example.com in better-call@4.6.7/x.ts');

    expect(out.text()).toBe(
      'failed for j***@example.com in better-call@4.6.7/x.ts',
    );
  });

  it('still calls the write callback, and can be undone', async () => {
    const out = capture();
    const restore = redactProcessOutput([out.stream]);

    await new Promise((done) => out.stream.write('a', done));
    restore();
    out.stream.write(' jan@example.com');

    expect(out.text()).toBe('a jan@example.com');
  });
});
