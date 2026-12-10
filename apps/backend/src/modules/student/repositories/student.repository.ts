import { PrismaService } from '@/core/prisma/prisma.service';
import { Prisma } from '@/generated/prisma/client';
import { StudentVerification } from '@/modules/student/domain/student';
import { Injectable } from '@nestjs/common';

export type PendingCode = {
  emailHash: string;
  domain: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
};

const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2002';

@Injectable()
export class StudentRepository {
  constructor(private readonly prisma: PrismaService) {}

  findVerification(userId: string): Promise<StudentVerification | null> {
    return this.prisma.studentVerification.findUnique({
      where: { userId },
      select: { domain: true, verifiedAt: true },
    });
  }

  async isEmailTakenByOther(
    emailHash: string,
    userId: string,
  ): Promise<boolean> {
    const row = await this.prisma.studentVerification.findUnique({
      where: { emailHash },
      select: { userId: true },
    });
    return row !== null && row.userId !== userId;
  }

  async savePendingCode(
    userId: string,
    code: Omit<PendingCode, 'attempts'>,
  ): Promise<void> {
    await this.prisma.studentEmailCode.upsert({
      where: { userId },
      create: { userId, ...code },
      update: { ...code, attempts: 0 },
    });
  }

  findPendingCode(userId: string): Promise<PendingCode | null> {
    return this.prisma.studentEmailCode.findUnique({
      where: { userId },
      select: {
        emailHash: true,
        domain: true,
        codeHash: true,
        expiresAt: true,
        attempts: true,
      },
    });
  }

  /**
   * Spends one try on this exact code, atomically, before it is compared: parallel guesses cannot
   * exceed `maxAttempts`. False when the tries are used up or the code was replaced or deleted.
   */
  async takeAttempt(
    userId: string,
    codeHash: string,
    maxAttempts: number,
  ): Promise<boolean> {
    const { count } = await this.prisma.studentEmailCode.updateMany({
      where: { userId, codeHash, attempts: { lt: maxAttempts } },
      data: { attempts: { increment: 1 } },
    });
    return count === 1;
  }

  async deleteExhaustedCode(
    userId: string,
    maxAttempts: number,
  ): Promise<void> {
    await this.prisma.studentEmailCode.deleteMany({
      where: { userId, attempts: { gte: maxAttempts } },
    });
  }

  /**
   * Stores the verification and drops the pending code in one transaction. Returns false when
   * another account already verified this address (the unique `emailHash` decides, not a read).
   */
  async verify(
    userId: string,
    emailHash: string,
    domain: string,
    verifiedAt: Date,
  ): Promise<boolean> {
    try {
      await this.prisma.$transaction([
        this.prisma.studentVerification.upsert({
          where: { userId },
          create: { userId, emailHash, domain, verifiedAt },
          update: { emailHash, domain, verifiedAt },
        }),
        this.prisma.studentEmailCode.deleteMany({ where: { userId } }),
      ]);
      return true;
    } catch (error) {
      if (isUniqueViolation(error)) return false;
      throw error;
    }
  }
}
