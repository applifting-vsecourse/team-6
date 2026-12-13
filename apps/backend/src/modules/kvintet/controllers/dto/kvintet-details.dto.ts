import { ApiProperty } from '@nestjs/swagger';

export class CommonPreferencesDto {
  @ApiProperty({ example: 'Praha', nullable: true })
  city!: string | null;

  @ApiProperty({
    enum: ['WEEKLY', 'BIWEEKLY', 'MONTHLY'],
    example: 'BIWEEKLY',
    nullable: true,
  })
  meetingFrequency!: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | null;

  @ApiProperty({ example: true })
  weekdays!: boolean;

  @ApiProperty({ example: false })
  weekends!: boolean;

  @ApiProperty({ example: false })
  mornings!: boolean;

  @ApiProperty({ example: false })
  afternoons!: boolean;

  @ApiProperty({ example: true })
  evenings!: boolean;
}

export class KvintetMemberDto {
  @ApiProperty({ example: 'usr_123' })
  userId!: string;

  @ApiProperty({ example: 'Jana Nováková', nullable: true })
  name!: string | null;

  @ApiProperty({ example: 'jana', nullable: true })
  username!: string | null;

  @ApiProperty({ example: 'Marketingová specialistka', nullable: true })
  role!: string | null;

  @ApiProperty({ example: ['Excel', 'španělštinu'] })
  teachTags!: string[];

  @ApiProperty({ example: ['Python', 'SQL'] })
  learnTags!: string[];

  @ApiProperty({ example: ['Turistika', 'Deskové hry'] })
  interestTags!: string[];

  @ApiProperty({ example: false })
  hasVoted!: boolean;

  @ApiProperty({ example: true })
  isCurrentUser!: boolean;
}

export class KvintetVoteStatusDto {
  @ApiProperty({
    example: true,
    description: 'Voting is open to the members, whether or not they voted',
  })
  isOpen!: boolean;

  @ApiProperty({
    example: 3,
    description: 'How many members it takes for voting to open',
  })
  minMembers!: number;

  @ApiProperty({
    example: true,
    description: 'Voting is open and the caller has not voted yet',
  })
  canVote!: boolean;

  @ApiProperty({ example: false })
  userHasVoted!: boolean;

  @ApiProperty({ example: 3 })
  votedCount!: number;

  @ApiProperty({ example: 4 })
  totalCount!: number;
}

export class KvintetDetailsDto {
  @ApiProperty({ example: 'kv_123' })
  id!: string;

  @ApiProperty({ example: 'AI v práci – co opravdu funguje' })
  title!: string;

  @ApiProperty({ example: 'Sdílíme prompty, které nám šetří čas.' })
  description!: string;

  @ApiProperty({
    example: 'data-ai',
    description: 'Category slug of the cover scene: the first category.',
  })
  cover!: string;

  @ApiProperty({ enum: ['FORMING', 'ACTIVE'], example: 'FORMING' })
  status!: 'FORMING' | 'ACTIVE';

  @ApiProperty({ example: '2026-10-21T10:00:00.000Z' })
  createdAt!: string;

  @ApiProperty({ example: '2026-10-21T12:00:00.000Z', nullable: true })
  activatedAt!: string | null;

  @ApiProperty({ type: CommonPreferencesDto, nullable: true })
  commonPreferences!: CommonPreferencesDto | null;

  @ApiProperty({ example: 5 })
  capacity!: number;

  @ApiProperty({ example: 1 })
  openSeatsCount!: number;

  @ApiProperty({ type: [KvintetMemberDto] })
  members!: KvintetMemberDto[];

  @ApiProperty({ type: KvintetVoteStatusDto })
  voteStatus!: KvintetVoteStatusDto;

  @ApiProperty({
    example: false,
    description:
      'Whether the caller has already seen the "Kvintet begins" page. The UI sends them there once, when the kvintet is ACTIVE and this is false.',
  })
  beginsSeen!: boolean;
}
