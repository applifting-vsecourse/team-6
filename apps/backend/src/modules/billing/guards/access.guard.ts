import { BillingService } from '@/modules/billing/services/billing.service';
import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';

/**
 * Lets through a caller who pays or is a verified student (#253). Runs after
 * `AuthenticatedUserGuard`, which puts the session on the request.
 */
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(private readonly billingService: BillingService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<{ session: { user: { id: string } } }>();
    if (await this.billingService.hasAccess(request.session.user.id)) {
      return true;
    }
    throw new HttpException(
      {
        code: 'subscription_required',
        message: 'A subscription or student status is required',
      },
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}
