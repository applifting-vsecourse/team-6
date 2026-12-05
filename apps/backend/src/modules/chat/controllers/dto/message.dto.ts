import { ApiProperty } from '@nestjs/swagger';

export class MessageDto {
  @ApiProperty({ example: 121 })
  id!: number;

  @ApiProperty({ enum: ['USER', 'SYSTEM', 'POLL'], example: 'USER' })
  kind!: 'USER' | 'SYSTEM' | 'POLL';

  @ApiProperty({
    example: 3,
    nullable: true,
    description: 'The poll a POLL message shows; null for other kinds.',
  })
  pollId!: number | null;

  @ApiProperty({ example: 'usr_123', nullable: true })
  authorId!: string | null;

  @ApiProperty({ example: 'Jana Nováková', nullable: true })
  authorName!: string | null;

  @ApiProperty({ example: 'jana', nullable: true })
  authorUsername!: string | null;

  @ApiProperty({ example: 'Thursday works for me.' })
  body!: string;

  @ApiProperty({ example: '2026-10-22T18:02:00.000Z' })
  createdAt!: string;
}
