import { ProfileRepository } from '@/modules/profile/repositories/profile.repository';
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

@Injectable()
export class OnboardedGuard implements CanActivate {
  constructor(
    @InjectBetterAuth private readonly betterAuth: BetterAuth,
    private readonly profiles: ProfileRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const session =
      request.session ??
      (await getSessionFromRequest(request, this.betterAuth));

    if (!session) {
      // 401: the caller is not signed in
      throw new UnauthorizedException();
    }

    request.session = session;

    if (!(await this.profiles.isOnboarded(session.user.id))) {
      // 403: signed in, but profile / onboarding is not complete
      throw new ForbiddenException({
        code: 'ONBOARDING_REQUIRED',
        message: 'Onboarding must be completed before accessing this resource',
      });
    }

    return true;
  }
}
