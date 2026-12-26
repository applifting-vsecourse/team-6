import {
  VENUE_STATUSES,
  VENUE_TYPES,
  VenueStatus,
  VenueType,
} from '@/modules/venue/domain/venue';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** An optional field left empty is null, not "". */
const trimToNull = (params: { value: unknown }): unknown => {
  const value = trim(params);
  return value === '' || value === undefined ? null : value;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** What a member sees of a partner venue. Nothing about the partnership belongs here. */
export class VenueDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ example: 'Café Lajka' })
  name!: string;

  @ApiProperty({ enum: VENUE_TYPES })
  type!: VenueType;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Big tables · Wi-Fi and sockets',
  })
  features!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Mon–Fri 8:00–22:00' })
  openingHours!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'cafelajka.cz' })
  website!: string | null;

  @ApiProperty({ example: 'Sokolovská 87, Praha 8 – Karlín' })
  address!: string;

  @ApiProperty({ example: 50.0921 })
  latitude!: number;

  @ApiProperty({ example: 14.4507 })
  longitude!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '4 min from Křižíkova',
  })
  nearestStop!: string | null;

  @ApiProperty({ example: '−15 % on drinks' })
  offer!: string;

  @ApiProperty({ type: String, nullable: true })
  conditions!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'For `GET /venues/:id/photo?v=`; null without a photo.',
  })
  photoVersion!: string | null;
}

/** The whole admin form. PUT replaces everything, so a field left out is emptied. */
export class SaveVenueDto {
  @ApiProperty({ example: 'Café Lajka' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @ApiProperty({ enum: VENUE_TYPES })
  @IsIn(VENUE_TYPES)
  type!: VenueType;

  @ApiProperty({ type: String, nullable: true, required: false })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(160)
  features: string | null = null;

  @ApiProperty({ type: String, nullable: true, required: false })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  openingHours: string | null = null;

  @ApiProperty({ type: String, nullable: true, required: false })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  // Shown to members as a link, so only a web address may get in.
  @Matches(/^(https?:\/\/)?[^\s:/]+\.[^\s:/]+(\/\S*)?$/i)
  website: string | null = null;

  @ApiProperty({ example: 'Sokolovská 87, Praha 8 – Karlín' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  address!: string;

  @ApiProperty({ example: 50.0921 })
  @IsNumber()
  @IsLatitude()
  latitude!: number;

  @ApiProperty({ example: 14.4507 })
  @IsNumber()
  @IsLongitude()
  longitude!: number;

  @ApiProperty({ type: String, nullable: true, required: false })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(80)
  nearestStop: string | null = null;

  @ApiProperty({ example: '−15 % on drinks' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  offer!: string;

  @ApiProperty({ type: String, nullable: true, required: false })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  conditions: string | null = null;

  @ApiProperty({
    type: Number,
    nullable: true,
    required: false,
    description: 'CZK',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1_000_000)
  monthlyFee: number | null = null;

  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    example: '2027-01-01',
  })
  @Transform(trimToNull)
  @IsOptional()
  @Matches(DAY)
  @IsDateString({ strict: true })
  partnerFrom: string | null = null;

  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    example: '2027-06-30',
  })
  @Transform(trimToNull)
  @IsOptional()
  @Matches(DAY)
  @IsDateString({ strict: true })
  partnerUntil: string | null = null;

  @ApiProperty({ type: String, nullable: true, required: false })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(80)
  contactName: string | null = null;

  @ApiProperty({ type: String, nullable: true, required: false })
  @Transform(trimToNull)
  @IsOptional()
  @IsEmail()
  @MaxLength(200)
  contactEmail: string | null = null;

  @ApiProperty({ type: String, nullable: true, required: false })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(40)
  contactPhone: string | null = null;

  @ApiProperty({ type: String, nullable: true, required: false })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note: string | null = null;

  @ApiProperty({ description: 'Saved, but not shown to kvintets' })
  @IsBoolean()
  paused!: boolean;
}

export class VenueNumbersDto {
  @ApiProperty({ description: 'Kvintets that saw the card, once per meeting' })
  suggested!: number;

  @ApiProperty({ description: 'Meetings the group agreed to hold there' })
  chosen!: number;

  @ApiProperty({ description: 'Members who opened the discount screen' })
  discountsShown!: number;
}

export class PartnerVenueDto extends VenueDto {
  @ApiProperty({ enum: VENUE_STATUSES })
  status!: VenueStatus;

  @ApiProperty({ type: Number, nullable: true })
  monthlyFee!: number | null;

  @ApiProperty({ type: String, nullable: true })
  partnerFrom!: string | null;

  @ApiProperty({ type: String, nullable: true })
  partnerUntil!: string | null;

  @ApiProperty({ type: String, nullable: true })
  contactName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  contactEmail!: string | null;

  @ApiProperty({ type: String, nullable: true })
  contactPhone!: string | null;

  @ApiProperty({ type: String, nullable: true })
  note!: string | null;

  @ApiProperty()
  paused!: boolean;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  endedAt!: Date | null;
}

export class PartnerVenueDetailDto extends PartnerVenueDto {
  @ApiProperty({ example: '2026-12' })
  month!: string;

  @ApiProperty({ type: VenueNumbersDto })
  monthNumbers!: VenueNumbersDto;
}

export class PartnerVenueRowDto extends PartnerVenueDto {
  @ApiProperty({ type: VenueNumbersDto, description: 'Since the start' })
  numbers!: VenueNumbersDto;
}

export class VenueSummaryDto {
  @ApiProperty()
  active!: number;

  @ApiProperty()
  paused!: number;

  @ApiProperty()
  ended!: number;

  @ApiProperty()
  suggestedThisMonth!: number;

  @ApiProperty({ description: 'Different kvintets behind suggestedThisMonth' })
  kvintetsThisMonth!: number;

  @ApiProperty()
  chosenThisMonth!: number;

  @ApiProperty({ description: 'CZK a month from the active partners' })
  monthlyIncome!: number;
}

export class VenueOverviewDto {
  @ApiProperty({ type: [PartnerVenueRowDto] })
  venues!: PartnerVenueRowDto[];

  @ApiProperty({ type: VenueSummaryDto })
  summary!: VenueSummaryDto;
}
