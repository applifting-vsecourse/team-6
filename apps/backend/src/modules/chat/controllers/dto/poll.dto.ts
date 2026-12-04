import { MAX_MESSAGE_ID } from '@/modules/chat/domain/message';
import { POLL_MAX_OPTIONS, POLL_MIN_OPTIONS } from '@/modules/chat/domain/poll';
import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsDateString,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';

export class CreatePollDto {
  @ApiProperty({
    type: [String],
    example: ['2026-10-29T16:00:00.000Z', '2026-10-30T15:30:00.000Z'],
    description: `${POLL_MIN_OPTIONS} to ${POLL_MAX_OPTIONS} distinct future dates and times (ISO 8601).`,
  })
  @IsArray()
  @ArrayMinSize(POLL_MIN_OPTIONS)
  @ArrayMaxSize(POLL_MAX_OPTIONS)
  @ArrayUnique()
  @IsDateString({}, { each: true })
  options!: string[];
}

export class VotePollDto {
  @ApiProperty({
    type: [Number],
    example: [12, 14],
    description:
      'Every option the caller ticks; an empty list withdraws all votes.',
  })
  @IsArray()
  @ArrayMaxSize(POLL_MAX_OPTIONS)
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(MAX_MESSAGE_ID, { each: true })
  optionIds!: number[];
}

export class ClosePollDto {
  @ApiProperty({
    required: false,
    example: 12,
    description:
      'The date to choose. Must be one with the most votes; on a tie it is how the closer picks. Omitted: the earlier of the leading dates.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_MESSAGE_ID)
  optionId?: number;
}

export class PollOptionDto {
  @ApiProperty({ example: 12 })
  id!: number;

  @ApiProperty({ example: '2026-10-29T16:00:00.000Z' })
  startsAt!: string;

  @ApiProperty({
    type: [String],
    description: 'Ids of the members who ticked it, oldest vote first.',
  })
  voterIds!: string[];

  @ApiProperty({ description: 'Whether the caller ticked it.' })
  mine!: boolean;
}

export class PollDto {
  @ApiProperty({ example: 3 })
  id!: number;

  @ApiProperty({ enum: ['OPEN', 'CLOSED'] })
  status!: 'OPEN' | 'CLOSED';

  @ApiProperty({ example: 'usr_123', nullable: true })
  createdBy!: string | null;

  @ApiProperty({
    description:
      'The caller may close it: the creator; any member once the creator has left or after `anyoneCanCloseAt`.',
  })
  canClose!: boolean;

  @ApiProperty({
    example: '2026-12-04T18:00:00.000Z',
    description:
      'From then on any member may close it, three days after it was created.',
  })
  anyoneCanCloseAt!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The chosen date; set when closed.',
  })
  chosenStartsAt!: string | null;

  @ApiProperty({ type: [PollOptionDto] })
  options!: PollOptionDto[];

  @ApiProperty({ example: 5, description: 'Current members of the kvintet.' })
  memberCount!: number;

  @ApiProperty({
    example: 4,
    description: 'Members who ticked at least one option.',
  })
  votedCount!: number;
}
