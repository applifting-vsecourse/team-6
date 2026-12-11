/** A reusable sign-up link for a month free (#256), as the admin sees it. */
export type TrialInvite = {
  id: string;
  code: string;
  expiresAt: Date;
  createdAt: Date;
  /** Accounts that got their trial from this link (a deleted account no longer counts). */
  signUps: number;
};
