import { randomInt } from 'crypto';
import { EmailService } from '@/core/email/interfaces/email-service.interface';
import {
  sameHash,
  studentCodeHash,
  studentEmailHash,
  StudentStatus,
  studentStatus,
  universityDomainOf,
} from '@/modules/student/domain/student';
import { StudentRepository } from '@/modules/student/repositories/student.repository';
import { renderStudentCodeEmail } from '@/modules/student/services/student-code-email';
import { Config } from '@/shared/config/config.service';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
} from '@nestjs/common';

export const CODE_TTL_MS = 10 * 60_000;
export const MAX_CODE_ATTEMPTS = 5;

const emailTaken = (): ConflictException =>
  new ConflictException({
    code: 'student_email_taken',
    message: 'This university e-mail already verifies another account',
  });

const codeInvalid = (): BadRequestException =>
  new BadRequestException({
    code: 'student_code_invalid',
    message: 'The code is wrong or has expired',
  });

@Injectable()
export class StudentService {
  constructor(
    private readonly studentRepository: StudentRepository,
    private readonly config: Config,
    @Inject('EmailService') private readonly emailService: EmailService,
  ) {}

  /** Who is a student, decided on the server. #253 reads this for free access. */
  async getStatus(userId: string, now = new Date()): Promise<StudentStatus> {
    return studentStatus(
      await this.studentRepository.findVerification(userId),
      now,
    );
  }

  async requestCode(userId: string, email: string): Promise<void> {
    const domain = universityDomainOf(email);
    if (!domain) {
      throw new BadRequestException({
        code: 'student_email_domain_not_allowed',
        message: 'Not an e-mail address of a listed Czech university',
      });
    }
    const emailHash = studentEmailHash(this.config.betterAuthSecret, email);
    if (await this.studentRepository.isEmailTakenByOther(emailHash, userId)) {
      throw emailTaken();
    }
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    await this.studentRepository.savePendingCode(userId, {
      emailHash,
      domain,
      codeHash: studentCodeHash(this.config.betterAuthSecret, userId, code),
      expiresAt: new Date(Date.now() + CODE_TTL_MS),
    });
    const html = await renderStudentCodeEmail(code);
    await this.emailService.sendEmail(
      email.trim(),
      'Your Kvintet student verification code',
      html,
    );
  }

  async confirmCode(userId: string, code: string): Promise<StudentStatus> {
    const now = new Date();
    const pending = await this.studentRepository.findPendingCode(userId);
    if (!pending || pending.expiresAt <= now) throw codeInvalid();
    const codeHash = studentCodeHash(
      this.config.betterAuthSecret,
      userId,
      code,
    );
    const tryLeft = await this.studentRepository.takeAttempt(
      userId,
      pending.codeHash,
      MAX_CODE_ATTEMPTS,
    );
    if (!tryLeft) throw codeInvalid();
    if (!sameHash(codeHash, pending.codeHash)) {
      await this.studentRepository.deleteExhaustedCode(
        userId,
        MAX_CODE_ATTEMPTS,
      );
      throw codeInvalid();
    }
    const verified = await this.studentRepository.verify(
      userId,
      pending.emailHash,
      pending.domain,
      now,
    );
    if (!verified) throw emailTaken();
    return studentStatus({ domain: pending.domain, verifiedAt: now }, now);
  }
}
