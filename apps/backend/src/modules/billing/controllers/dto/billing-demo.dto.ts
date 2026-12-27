import { DEMO_STATES, DemoState } from '@/modules/billing/domain/billing';
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, MaxLength } from 'class-validator';

export class SetDemoStateDto {
  @ApiProperty({ enum: DEMO_STATES })
  @IsIn(DEMO_STATES)
  state!: DemoState;
}

export class EnableDemoDto {
  @ApiProperty({ example: 'jana@example.com' })
  @IsEmail()
  @MaxLength(254)
  email!: string;
}

export class DemoAccountDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;
}
