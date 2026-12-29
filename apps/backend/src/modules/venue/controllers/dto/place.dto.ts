import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { VenueDto } from './venue.dto';

export class SuggestPlaceDto {
  @ApiProperty({ description: 'The venue the tip showed' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  venueId!: string;
}

export class VotePlaceDto {
  @ApiProperty({
    type: Boolean,
    nullable: true,
    description:
      'true = "Works for me", false = "Somewhere else", null takes the vote back',
  })
  @ValidateIf((_, value) => value !== null)
  @IsBoolean()
  works!: boolean | null;
}

export class HideVenueTipDto {
  @ApiProperty()
  @IsBoolean()
  hidden!: boolean;
}

export class SuggestedByDto {
  @ApiProperty()
  name!: string;

  @ApiProperty()
  isMe!: boolean;
}

export class PlaceDto {
  @ApiProperty({ example: 3 })
  id!: number;

  @ApiProperty({
    enum: ['VOTING', 'AGREED', 'DECLINED', 'REPLACED', 'PARTNER_ENDED'],
    description:
      '`PARTNER_ENDED`: still being voted on when the venue stopped being a partner.',
  })
  status!: 'VOTING' | 'AGREED' | 'DECLINED' | 'REPLACED' | 'PARTNER_ENDED';

  @ApiProperty({ example: '2026-10-29T17:00:00.000Z' })
  startsAt!: string;

  @ApiProperty({ example: '2026-10-22T16:31:00.000Z' })
  createdAt!: string;

  @ApiProperty({ type: VenueDto })
  venue!: VenueDto;

  @ApiProperty({
    type: SuggestedByDto,
    nullable: true,
    description: 'Null once they deleted their account.',
  })
  suggestedBy!: SuggestedByDto | null;

  @ApiProperty()
  worksCount!: number;

  @ApiProperty()
  elsewhereCount!: number;

  @ApiProperty({ type: Boolean, nullable: true })
  myVote!: boolean | null;

  @ApiProperty()
  canVote!: boolean;

  @ApiProperty({ description: 'Agreed, and today is the meeting day.' })
  isDiscountOpen!: boolean;

  @ApiProperty({ example: 5 })
  memberCount!: number;

  @ApiProperty({ example: 3, description: 'Votes that decide it' })
  votesNeeded!: number;
}

export class MeetingDto {
  @ApiProperty({ example: '2026-10-29T17:00:00.000Z' })
  startsAt!: string;

  @ApiProperty()
  isFirst!: boolean;
}

export class VenueTipHiddenDto {
  @ApiProperty({ type: String, nullable: true })
  name!: string | null;
}

export class WhereToMeetDto {
  @ApiProperty({
    type: MeetingDto,
    nullable: true,
    description: 'Null without an upcoming date: no card at all.',
  })
  meeting!: MeetingDto | null;

  @ApiProperty({ type: VenueDto, nullable: true })
  venue!: VenueDto | null;

  @ApiProperty({ type: VenueTipHiddenDto, nullable: true })
  hidden!: VenueTipHiddenDto | null;

  @ApiProperty({ type: PlaceDto, nullable: true })
  place!: PlaceDto | null;

  @ApiProperty({
    enum: ['me', 'others'],
    nullable: true,
    description:
      'There is no tip because the caller, or someone else, has no place on the map. Never says who.',
  })
  missingLocation!: 'me' | 'others' | null;
}
