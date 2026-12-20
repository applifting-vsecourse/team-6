import { KvintetRepository } from '@/modules/kvintet/repositories/kvintet.repository';
import {
  BetterAuth,
  InjectBetterAuth,
} from '@/shared/auth/providers/better-auth.provider';
import { getSessionFromRequest } from '@/shared/auth/utils/get-session-from-request';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

/** Lets in only a member of a kvintet, whatever its status. */
@Injectable()
export class MemberGuard implements CanActivate {
  constructor(
    @InjectBetterAuth private readonly betterAuth: BetterAuth,
    private readonly kvintets: KvintetRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const session =
      request.session ??
      (await getSessionFromRequest(request, this.betterAuth));

    if (!session) {
      throw new UnauthorizedException();
    }

    request.session = session;

    if (!(await this.kvintets.isMember(session.user.id))) {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'forbidden',
        message: 'Caller is not a member of any kvintet',
      });
    }

    return true;
  }
}
