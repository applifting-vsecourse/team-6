import { BillingService } from '@/modules/billing/services/billing.service';
import { User } from '@/shared/auth/decorators/user.decorator';
import { Identity } from '@/shared/auth/domain/identity';
import { AuthenticatedUserGuard } from '@/shared/auth/guards/authenticated-user.guard';
import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { BillingStatusDto, PriceDto } from './dto/billing.dto';

@ApiTags('billing')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: 'Not signed in' })
@UseGuards(AuthenticatedUserGuard)
@Controller()
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get('me/billing')
  @ApiOperation({
    summary: 'Does the caller have access, and through what',
    description:
      'Checkout, the Customer Portal and the webhook are BetterAuth Stripe plugin routes under /api/auth.',
  })
  @ApiOkResponse({ type: BillingStatusDto })
  getStatus(@User() user: Identity): Promise<BillingStatusDto> {
    return this.billingService.getStatus(user.id);
  }

  @Get('billing/price')
  @ApiOperation({ summary: 'The yearly price, as set in Stripe' })
  @ApiOkResponse({ type: PriceDto })
  @ApiNotFoundResponse({ description: 'billing_disabled' })
  getPrice(@User() user: Identity): Promise<PriceDto> {
    return this.billingService.getPrice(user.id);
  }
}
