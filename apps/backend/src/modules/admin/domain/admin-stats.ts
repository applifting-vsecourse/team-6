// Aggregates and kvintet rows only: no user ids, names, e-mails or message content ever go in here.
export type AdminKvintet = {
  id: string;
  title: string;
  /** Slug of the first topic. */
  category: string | null;
  status: 'FORMING' | 'ACTIVE';
  members: number;
  /** Its members can vote to start. */
  votingOpen: boolean;
  createdAt: Date;
};

export type AdminStats = {
  users: {
    registered: number;
    /** Registered in the last 7 days. */
    registeredThisWeek: number;
    onboarded: number;
    activeToday: number;
    inKvintet: number;
    inActiveKvintet: number;
  };
  /** Every kvintet there is; `kvintets` holds only the newest ones. */
  kvintetsTotal: number;
  kvintets: AdminKvintet[];
};
