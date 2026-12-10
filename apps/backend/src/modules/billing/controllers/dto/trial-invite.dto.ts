import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate } from 'class-validator';

export class CreateTrialInviteDto {
  @ApiProperty({ example: '2027-01-31T23:59:59.000Z', format: 'date-time' })
  @Type(() => Date)
  @IsDate()
  expiresAt!: Date;
}

export class TrialInviteDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({
    description: 'Goes into the sign-up link: /signup?invite=<code>',
  })
  code!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  expiresAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ description: 'Accounts that got their trial from this link' })
  signUps!: number;
}

export class TrialInviteCheckDto {
  @ApiProperty({ type: String, format: 'date-time' })
  expiresAt!: Date;
}
