import { PrismaService } from '@/core/prisma/prisma.service';
import { StudentRepository } from '@/modules/student/repositories/student.repository';
import { INestApplication } from '@nestjs/common';
import { createTestApp } from './create-test-app';
import { signedInUser, type SignedInUser } from './sign-in';

// The e-mail body is just the code, so the test can read what the user would.
jest.mock('@/modules/student/services/student-code-email', () => ({
  renderStudentCodeEmail: (code: string): Promise<string> =>
    Promise.resolve(code),
}));

type Status = {
  status: 'none' | 'verified' | 'expired';
  domain: string | null;
  verifiedUntil: string | null;
};

describe('student verification against a real Postgres', () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;
  let sendEmail: jest.Mock;
  let counter = 0;

  beforeAll(async () => {
    ({ app, baseUrl } = await createTestApp());
    prisma = app.get(PrismaService);
    // As main.ts does in production, so x-forwarded-for sets the client address.
    app.getHttpAdapter().getInstance().set('trust proxy', 1);
    sendEmail = jest.fn(() => Promise.resolve());
    app.get<{ sendEmail: jest.Mock }>('EmailService').sendEmail = sendEmail;
  });

  beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE "user" CASCADE`;
    sendEmail.mockClear();
  });

  afterAll(async () => {
    await app.close();
  });

  const call = (
    user: User | null,
    method: string,
    path: string,
    body?: unknown,
  ): Promise<Response> =>
    fetch(`${baseUrl}/api/me/student${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        // One client address per user: the code endpoints allow 5 calls a minute per address.
        ...(user
          ? { cookie: user.cookie, 'x-forwarded-for': `10.0.0.${user.ip}` }
          : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  type User = SignedInUser & { ip: number };
  const signUp = async (): Promise<User> => ({
    ...(await signedInUser(prisma, `student-user-${++counter}`)),
    ip: counter,
  });

  const lastCode = (): string =>
    sendEmail.mock.calls[sendEmail.mock.calls.length - 1][2] as string;

  const verify = async (user: User, email: string): Promise<Response> => {
    expect((await call(user, 'POST', '/email', { email })).status).toBe(204);
    return call(user, 'POST', '/email/confirm', { code: lastCode() });
  };

  it('requires a session', async () => {
    expect((await call(null, 'GET', '')).status).toBe(401);
    expect(
      (await call(null, 'POST', '/email', { email: 'a@cuni.cz' })).status,
    ).toBe(401);
  });

  it('starts as not a student', async () => {
    const user = await signUp();
    const res = await call(user, 'GET', '');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      status: 'none',
      domain: null,
      verifiedUntil: null,
    });
  });

  it('refuses an address outside the university list and sends nothing', async () => {
    const user = await signUp();
    const res = await call(user, 'POST', '/email', { email: 'jan@gmail.com' });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { code: string }).code).toBe(
      'student_email_domain_not_allowed',
    );
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('verifies a student for a year with the mailed code, storing no address', async () => {
    const user = await signUp();

    const res = await verify(user, 'Jan.Novak@Student.Cuni.cz');

    expect(res.status).toBe(200);
    const body = (await res.json()) as Status;
    expect(body.status).toBe('verified');
    expect(body.domain).toBe('cuni.cz');
    const days =
      (new Date(body.verifiedUntil!).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(364);
    expect(sendEmail.mock.calls[0][0]).toBe('Jan.Novak@Student.Cuni.cz');
    const row = await prisma.studentVerification.findUniqueOrThrow({
      where: { userId: user.id },
    });
    expect(JSON.stringify(row).toLowerCase()).not.toContain('novak');
    expect(
      await prisma.studentEmailCode.count({ where: { userId: user.id } }),
    ).toBe(0);
  });

  it('lets one address verify one account only, however it is written', async () => {
    const first = await signUp();
    const second = await signUp();
    expect((await verify(first, 'jan@cuni.cz')).status).toBe(200);

    const res = await call(second, 'POST', '/email', {
      email: 'JAN+second@cuni.cz',
    });

    expect(res.status).toBe(409);
    expect(((await res.json()) as { code: string }).code).toBe(
      'student_email_taken',
    );
  });

  it('decides a race for one address in the database', async () => {
    const first = await signUp();
    const second = await signUp();
    await call(first, 'POST', '/email', { email: 'jan@cuni.cz' });
    const firstCode = lastCode();
    await call(second, 'POST', '/email', { email: 'jan@cuni.cz' });
    const secondCode = lastCode();

    expect(
      (await call(first, 'POST', '/email/confirm', { code: firstCode })).status,
    ).toBe(200);
    expect(
      (await call(second, 'POST', '/email/confirm', { code: secondCode }))
        .status,
    ).toBe(409);
  });

  it('drops the code after five wrong attempts', async () => {
    const user = await signUp();
    await call(user, 'POST', '/email', { email: 'jan@vse.cz' });
    const wrong = lastCode() === '000000' ? '111111' : '000000';

    for (let i = 0; i < 5; i++) {
      const res = await call(user, 'POST', '/email/confirm', { code: wrong });
      expect(((await res.json()) as { code: string }).code).toBe(
        'student_code_invalid',
      );
    }

    expect(
      await prisma.studentEmailCode.count({ where: { userId: user.id } }),
    ).toBe(0);
    expect((await call(user, 'GET', '')).status).toBe(200);
  });

  it('allows five tries even when guesses arrive at once', async () => {
    const user = await signUp();
    await call(user, 'POST', '/email', { email: 'jan@upol.cz' });
    const { codeHash } = await prisma.studentEmailCode.findUniqueOrThrow({
      where: { userId: user.id },
    });
    const repository = app.get(StudentRepository);

    const taken = await Promise.all(
      Array.from({ length: 10 }, () =>
        repository.takeAttempt(user.id, codeHash, 5),
      ),
    );

    expect(taken.filter(Boolean)).toHaveLength(5);
  });

  it('reads as expired a year after verifying', async () => {
    const user = await signUp();
    await verify(user, 'jan@muni.cz');
    await prisma.studentVerification.update({
      where: { userId: user.id },
      data: { verifiedAt: new Date(Date.now() - 366 * 86_400_000) },
    });

    const body = (await (await call(user, 'GET', '')).json()) as Status;

    expect(body.status).toBe('expired');
  });

  it('frees the address when the account is deleted', async () => {
    const first = await signUp();
    await verify(first, 'jan@cvut.cz');
    await prisma.user.delete({ where: { id: first.id } });

    expect((await verify(await signUp(), 'jan@cvut.cz')).status).toBe(200);
  });
});
