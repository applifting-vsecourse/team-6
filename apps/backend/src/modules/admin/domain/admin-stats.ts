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
  /** People, not rows; the rules are in ARCHITECTURE, "Admin stats". */
  subscriptions: {
    paying: number;
    /** Of those paying, subscribed in the last 7 days. */
    payingThisWeek: number;
    /** On a running invite trial and not subscribed yet. */
    freeMonth: number;
    /** Of those on a free month, signed up in the last 7 days. */
    freeMonthThisWeek: number;
    students: number;
    paymentFailed: number;
  };
  /** Every kvintet there is; `kvintets` holds only the newest ones. */
  kvintetsTotal: number;
  kvintets: AdminKvintet[];
};
