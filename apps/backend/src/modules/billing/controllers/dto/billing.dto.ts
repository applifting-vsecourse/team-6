import { ApiProperty } from '@nestjs/swagger';

export class SubscriptionDto {
  @ApiProperty({
    example: 'active',
    description:
      'Stripe subscription status: active, trialing, past_due, unpaid, canceled, …',
  })
  status!: string;

  @ApiProperty({
    example: '2027-01-10T10:00:00.000Z',
    nullable: true,
    type: String,
    format: 'date-time',
  })
  periodEnd!: Date | null;

  @ApiProperty({ description: 'Cancelled; access ends at periodEnd' })
  cancelAtPeriodEnd!: boolean;
}

export class BillingStatusDto {
  @ApiProperty({
    description:
      'False while Stripe is not configured (unless a demo account); then nobody pays',
  })
  enabled!: boolean;

  @ApiProperty({ description: 'May the caller join or start a kvintet' })
  hasAccess!: boolean;

  @ApiProperty({
    enum: ['student', 'subscription', 'free', 'trial'],
    nullable: true,
    type: String,
  })
  via!: 'student' | 'subscription' | 'free' | 'trial' | null;

  @ApiProperty({ type: SubscriptionDto, nullable: true })
  subscription!: SubscriptionDto | null;

  @ApiProperty({
    description: 'End of the invite trial (#256) while it runs',
    example: '2027-01-10T10:00:00.000Z',
    nullable: true,
    type: String,
    format: 'date-time',
  })
  trialEndsAt!: Date | null;

  @ApiProperty({ description: 'The subscription is simulated: no Stripe' })
  demo!: boolean;
}

export class PriceDto {
  @ApiProperty({ example: 990, description: 'Yearly price in major units' })
  amount!: number;

  @ApiProperty({ example: 'CZK' })
  currency!: string;
}
