import type { MeetingFrequency } from '@/modules/matching/matching';
import { CommonAvailabilityDto } from './feed-item.dto';

/** A member as a signed-out visitor sees them: a role, never a name, tag or id. */
export class FormingPreviewMemberDto {
  position!: string | null;
}

export class FormingPreviewItemDto {
  id!: string;
  title!: string;
  /** Free text from whoever started it; public while the kvintet is forming. */
  description!: string;
  /** Category slugs, 1–3, in reference order. */
  categories!: string[];
  /** Category slug of the cover scene: the first of `categories`. */
  cover!: string;
  capacity!: number;
  memberCount!: number;
  /** Set only when every member picked the same meeting frequency. */
  meetingFrequency!: MeetingFrequency | null;
  commonAvailability!: CommonAvailabilityDto;
  members!: FormingPreviewMemberDto[];
}

export class FormingPreviewDto {
  /** The newest forming kvintets, at most three. */
  items!: FormingPreviewItemDto[];
}
