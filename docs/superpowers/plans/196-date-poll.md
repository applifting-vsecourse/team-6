# #196 date poll plan

1. Schema: PollStatus, MessageKind.POLL, Message.pollId, KvintetPoll(+Option, Vote w/ kvintetId composite FK to member), migration.
2. Backend (chat module): PollRepository (locks kvintet, create/vote/close/get), PollService, PollController under kvintets/mine/polls; countUnread counts USER+POLL; docs/ARCHITECTURE.md.
3. Integration tests test/poll.e2e-spec.ts (create, vote, change vote, close, vote vs leave, 401/403, 409 forming, one open poll, auto-close).
4. Frontend: pollApi + hooks (optimistic vote), PollMessage, CreatePollSheet (shadcn calendar/popover + time), Find a date button/chip, MessageItem POLL + poll_closed system line, i18n en+cs.
5. Unit tests, selenium tests (+test_12), check-all, screenshots, review/196/PR.md.
