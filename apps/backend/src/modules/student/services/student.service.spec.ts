import { EmailService } from '@/core/email/interfaces/email-service.interface';
import {
  studentCodeHash,
  studentEmailHash,
} from '@/modules/student/domain/student';
import {
  PendingCode,
  StudentRepository,
} from '@/modules/student/repositories/student.repository';
import {
  MAX_CODE_ATTEMPTS,
  StudentService,
} from '@/modules/student/services/student.service';
import { Config } from '@/shared/config/config.service';
import { mock } from 'jest-mock-extended';

jest.mock('@/modules/student/services/student-code-email', () => ({
  renderStudentCodeEmail: (code: string): Promise<string> =>
    Promise.resolve(`code:${code}`),
}));

describe('StudentService', () => {
  const secret = 'test-secret';
  const repository = mock<StudentRepository>();
  const emailService = mock<EmailService>();
  const service = new StudentService(
    repository,
    { betterAuthSecret: secret } as Config,
    emailService,
  );

  const pending = (overrides: Partial<PendingCode> = {}): PendingCode => ({
    emailHash: studentEmailHash(secret, 'jan@cuni.cz'),
    domain: 'cuni.cz',
    codeHash: studentCodeHash(secret, 'u1', '123456'),
    expiresAt: new Date(Date.now() + 60_000),
    attempts: 0,
    ...overrides,
  });

  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe('requestCode', () => {
    it('rejects an address outside the university list', async () => {
      await expect(
        service.requestCode('u1', 'jan@gmail.com'),
      ).rejects.toMatchObject({
        response: { code: 'student_email_domain_not_allowed' },
      });
      expect(emailService.sendEmail).not.toHaveBeenCalled();
    });

    it('rejects an address that verifies another account', async () => {
      repository.isEmailTakenByOther.mockResolvedValue(true);
      await expect(
        service.requestCode('u1', 'jan@cuni.cz'),
      ).rejects.toMatchObject({ response: { code: 'student_email_taken' } });
      expect(emailService.sendEmail).not.toHaveBeenCalled();
    });

    it('stores only hashes and mails a 6-digit code to the address', async () => {
      repository.isEmailTakenByOther.mockResolvedValue(false);

      await service.requestCode('u1', 'Jan@Student.Cuni.cz');

      const [to, , html] = emailService.sendEmail.mock.calls[0];
      expect(to).toBe('Jan@Student.Cuni.cz');
      const code = html.replace('code:', '');
      expect(code).toMatch(/^\d{6}$/);
      expect(repository.savePendingCode).toHaveBeenCalledWith('u1', {
        emailHash: studentEmailHash(secret, 'jan@student.cuni.cz'),
        domain: 'cuni.cz',
        codeHash: studentCodeHash(secret, 'u1', code),
        expiresAt: expect.any(Date) as Date,
      });
    });
  });

  describe('confirmCode', () => {
    it('rejects when no code is pending', async () => {
      repository.findPendingCode.mockResolvedValue(null);
      await expect(service.confirmCode('u1', '123456')).rejects.toMatchObject({
        response: { code: 'student_code_invalid' },
      });
    });

    it('rejects an expired code', async () => {
      repository.findPendingCode.mockResolvedValue(
        pending({ expiresAt: new Date(Date.now() - 1) }),
      );
      await expect(service.confirmCode('u1', '123456')).rejects.toMatchObject({
        response: { code: 'student_code_invalid' },
      });
      expect(repository.verify).not.toHaveBeenCalled();
    });

    it('spends a try on a wrong code and drops the code once tries run out', async () => {
      repository.findPendingCode.mockResolvedValue(pending());
      repository.takeAttempt.mockResolvedValue(true);
      await expect(service.confirmCode('u1', '654321')).rejects.toMatchObject({
        response: { code: 'student_code_invalid' },
      });
      expect(repository.takeAttempt).toHaveBeenCalledWith(
        'u1',
        pending().codeHash,
        MAX_CODE_ATTEMPTS,
      );
      expect(repository.deleteExhaustedCode).toHaveBeenCalledWith(
        'u1',
        MAX_CODE_ATTEMPTS,
      );
      expect(repository.verify).not.toHaveBeenCalled();
    });

    it('rejects even the right code once no try is left', async () => {
      repository.findPendingCode.mockResolvedValue(pending());
      repository.takeAttempt.mockResolvedValue(false);
      await expect(service.confirmCode('u1', '123456')).rejects.toMatchObject({
        response: { code: 'student_code_invalid' },
      });
      expect(repository.verify).not.toHaveBeenCalled();
    });

    it('verifies the user for a year with the right code', async () => {
      repository.findPendingCode.mockResolvedValue(pending());
      repository.takeAttempt.mockResolvedValue(true);
      repository.takeAttempt.mockResolvedValue(true);
      repository.verify.mockResolvedValue(true);

      const status = await service.confirmCode('u1', '123456');

      expect(status.status).toBe('verified');
      expect(status.domain).toBe('cuni.cz');
      expect(repository.verify).toHaveBeenCalledWith(
        'u1',
        studentEmailHash(secret, 'jan@cuni.cz'),
        'cuni.cz',
        expect.any(Date),
      );
    });

    it('reports the address as taken when another account won the race', async () => {
      repository.findPendingCode.mockResolvedValue(pending());
      repository.takeAttempt.mockResolvedValue(true);
      repository.takeAttempt.mockResolvedValue(true);
      repository.verify.mockResolvedValue(false);
      await expect(service.confirmCode('u1', '123456')).rejects.toMatchObject({
        response: { code: 'student_email_taken' },
      });
    });
  });
});
