/** A member as a signed-out visitor sees them: a role, never a name, tag or id. */
export class FormingPreviewMemberDto {
  position!: string | null;
}

export class FormingPreviewItemDto {
  id!: string;
  title!: string;
  /** Category slugs, 1–3, in reference order. */
  categories!: string[];
  /** Category slug of the cover scene: the first of `categories`. */
  cover!: string;
  capacity!: number;
  memberCount!: number;
  members!: FormingPreviewMemberDto[];
}

export class FormingPreviewDto {
  /** The newest forming kvintets, at most three. */
  items!: FormingPreviewItemDto[];
}
