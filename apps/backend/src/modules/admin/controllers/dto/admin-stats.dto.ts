import { ApiProperty } from '@nestjs/swagger';

export class AdminUserStatsDto {
  @ApiProperty({ example: 48 })
  registered!: number;

  @ApiProperty({ example: 6, description: 'Registered in the last 7 days' })
  registeredThisWeek!: number;

  @ApiProperty({ example: 41, description: 'Finished onboarding' })
  onboarded!: number;

  @ApiProperty({
    example: 12,
    description: 'Users with a session created or refreshed since 00:00 UTC',
  })
  activeToday!: number;

  @ApiProperty({ example: 29, description: 'Members of any kvintet' })
  inKvintet!: number;

  @ApiProperty({ example: 22, description: 'Members of a started kvintet' })
  inActiveKvintet!: number;
}

export class AdminKvintetDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'AI at work' })
  title!: string;

  @ApiProperty({
    example: 'technology',
    nullable: true,
    type: String,
    description: 'Slug of the first topic',
  })
  category!: string | null;

  @ApiProperty({ enum: ['FORMING', 'ACTIVE'] })
  status!: 'FORMING' | 'ACTIVE';

  @ApiProperty({ example: 3, description: 'Seats taken, 0–5' })
  members!: number;

  @ApiProperty({ example: true, description: 'Its members can vote to start' })
  votingOpen!: boolean;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;
}

// Aggregates and kvintet rows only: no user ids, names or message content ever go in here.
export class AdminStatsDto {
  @ApiProperty({ type: AdminUserStatsDto })
  users!: AdminUserStatsDto;

  @ApiProperty({
    example: 250,
    description: 'All kvintets; `kvintets` is capped at the newest 200',
  })
  kvintetsTotal!: number;

  @ApiProperty({ type: [AdminKvintetDto], description: 'Newest first' })
  kvintets!: AdminKvintetDto[];
}
