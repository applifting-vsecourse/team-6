import { redactProcessOutput } from '@/shared/logging/redact';
import { ResendAdapter } from './resend-adapter';

const send = jest.fn();
jest.mock('resend', () => ({
  Resend: jest.fn().mockImplementation(() => ({ emails: { send } })),
}));

describe('ResendAdapter', () => {
  const config = { apiKey: 're_test', from: 'Kvintet <no-reply@kvintet.test>' };
  const adapter = new ResendAdapter(config);

  beforeEach(() => send.mockReset());
  afterEach(() => jest.restoreAllMocks());

  it('sends to the real address', async () => {
    send.mockResolvedValue({ error: null });

    await adapter.sendEmail('jan@example.com', 'Subject', '<p>Hi</p>');

    expect(send).toHaveBeenCalledWith({
      from: config.from,
      to: 'jan@example.com',
      subject: 'Subject',
      html: '<p>Hi</p>',
    });
  });

  it('names the failed recipient only in masked form once the output is redacted', async () => {
    send.mockResolvedValue({
      error: {
        name: 'validation_error',
        message: 'rejected jan@example.com: invalid recipient',
      },
    });
    const written = jest.fn().mockReturnValue(true);
    jest.spyOn(process.stderr, 'write').mockImplementation(written);
    const restore = redactProcessOutput([process.stderr]);

    await expect(
      adapter.sendEmail('jan@example.com', 'Subject', '<p>Hi</p>'),
    ).rejects.toThrow('Resend delivery failed');
    restore();

    const output = written.mock.calls.map((call) => String(call[0])).join('');
    expect(output).toContain('j***@example.com');
    expect(output).toContain('rejected [redacted-email]');
    expect(output).not.toContain('jan@example.com');
    // The line was written by the real Nest logger.
    expect(output).toContain('ResendAdapter');
  });
});
