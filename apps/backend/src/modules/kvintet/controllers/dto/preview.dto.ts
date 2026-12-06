import type { MeetingFrequency } from '@/generated/prisma/client';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { CommonAvailabilityDto } from './feed-item.dto';

const FREQUENCIES: MeetingFrequency[] = ['WEEKLY', 'BIWEEKLY', 'MONTHLY'];

/** A list of tag ids, within the same limits as when the profile is saved. */
function IsTagIds(): PropertyDecorator {
  const decorators = [
    ApiPropertyOptional({ type: [String], example: ['1', '2'] }),
    IsOptional(),
    IsArray(),
    ArrayMaxSize(50),
    IsString({ each: true }),
    Matches(/^[1-9]\d{0,8}$/, { each: true }),
  ];
  return (target, key) =>
    decorators.forEach((decorate) => decorate(target, key));
}

/**
 * The onboarding answers so far, saved or not. Every field is optional; the limits are those of
 * saving the profile. Sent in a body so a location never appears in a URL.
 */
export class PreviewRequestDto {
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  roles?: string[];

  @IsTagIds()
  teachTagIds?: string[];

  @IsTagIds()
  learnTagIds?: string[];

  @IsTagIds()
  interestTagIds?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  weekdays?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  weekends?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  mornings?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  afternoons?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  evenings?: boolean;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-90)
  @Max(90)
  latitude?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-180)
  @Max(180)
  longitude?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(500)
  radiusKm?: number | null;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  expectations?: string[];

  @ApiPropertyOptional({ enum: FREQUENCIES, nullable: true })
  @IsOptional()
  @IsIn(FREQUENCIES)
  meetingFrequency?: MeetingFrequency | null;
}

export class PreviewItemDto {
  id!: string;
  title!: string;
  /** Category slug of the cover scene. */
  cover!: string;
  capacity!: number;
  memberCount!: number;
  /** Set only when every member picked the same meeting frequency. */
  meetingFrequency!: MeetingFrequency | null;
  commonAvailability!: CommonAvailabilityDto;
}

export class PreviewDto {
  /** How many open kvintets fit these answers; all of them when `fallback`. */
  count!: number;
  /** True when none reached the match threshold, so every open one counts. */
  fallback!: boolean;
  /** The best five, best first. */
  items!: PreviewItemDto[];
}
