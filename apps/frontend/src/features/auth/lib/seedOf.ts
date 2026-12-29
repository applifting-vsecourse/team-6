// A person is always drawn from the same string, so the header, the menus and the chat agree.
// An empty username falls back to the id, hence `||` and not `??`.
export const seedOf = (user: { id: string; username: string }) => user.username || user.id
