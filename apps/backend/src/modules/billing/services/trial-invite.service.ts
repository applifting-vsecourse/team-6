import { randomBytes } from 'node:crypto';
import { isInviteValid } from '@/modules/billing/domain/billing';
import { TrialInvite } from '@/modules/billing/domain/trial-invite';
import { TrialInviteRepository } from '@/modules/billing/repositories/trial-invite.repository';
import {
  BadRequestException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

@Injectable()
export class TrialInviteService {
  constructor(private readonly repository: TrialInviteRepository) {}

  async create(expiresAt: Date, now = new Date()): Promise<TrialInvite> {
    if (!isInviteValid({ expiresAt }, now)) {
      throw new BadRequestException({
        code: 'trial_invite_expiry_past',
        message: 'The expiry date must be in the future',
      });
    }
    // Unguessable: the link itself is the permission to a free month.
    return this.repository.create(
      randomBytes(16).toString('base64url'),
      expiresAt,
    );
  }

  list(): Promise<TrialInvite[]> {
    return this.repository.list();
  }

  async expire(id: string, now = new Date()): Promise<void> {
    if (!(await this.repository.expire(id, now))) {
      throw new NotFoundException({
        code: 'trial_invite_not_found',
        message: 'No such invite',
      });
    }
  }

  /** What the sign-up page shows before the account exists; the sign-up hook decides again. */
  async check(code: string, now = new Date()): Promise<{ expiresAt: Date }> {
    const invite = await this.repository.findByCode(code);
    if (!invite) {
      throw new NotFoundException({
        code: 'trial_invite_not_found',
        message: 'No such invite',
      });
    }
    if (!isInviteValid(invite, now)) {
      throw new GoneException({
        code: 'trial_invite_expired',
        message: 'The invite has expired',
      });
    }
    return { expiresAt: invite.expiresAt };
  }
}
