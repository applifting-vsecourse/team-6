import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, Matches, MaxLength } from 'class-validator';

export class RequestStudentCodeDto {
  @ApiProperty({ example: 'jan.novak@student.cuni.cz' })
  @IsEmail()
  @MaxLength(254)
  email!: string;
}

export class ConfirmStudentCodeDto {
  @ApiProperty({ example: '042117' })
  @Matches(/^\d{6}$/)
  code!: string;
}

export class StudentStatusDto {
  @ApiProperty({ enum: ['none', 'verified', 'expired'], example: 'verified' })
  status!: 'none' | 'verified' | 'expired';

  @ApiProperty({ example: 'cuni.cz', nullable: true, type: String })
  domain!: string | null;

  @ApiProperty({
    example: '2027-12-10T10:00:00.000Z',
    nullable: true,
    type: String,
    format: 'date-time',
  })
  verifiedUntil!: Date | null;
}
