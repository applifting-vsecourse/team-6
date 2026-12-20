type Roles = { roles?: string[] | null; position?: string | null };

/** The roles of a profile. One that has only the older `position` counts it as its role. */
export const rolesOf = ({ roles, position }: Roles): string[] =>
  roles?.length ? roles : position ? [position] : [];

/**
 * What to store for the roles that came in. `position` is always the first role. Nothing came in
 * (both undefined) means nothing changes; an empty list without a position clears both.
 */
export const rolesToSave = (
  input: Roles,
): { roles?: string[]; position?: string | null } => {
  if (input.roles === undefined && input.position === undefined) return {};
  const roles = rolesOf(input);
  return { roles, position: roles[0] ?? null };
};
