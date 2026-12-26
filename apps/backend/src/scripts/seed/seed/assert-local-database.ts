const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

/**
 * Demo accounts have a public password, so they may only ever exist on a developer's machine or in
 * CI. The stack we deploy fails both checks: it runs with NODE_ENV=production and reaches Postgres
 * by the host name `db`.
 */
export const assertLocalDatabase = (
  databaseUrl: string | undefined,
  nodeEnv: string | undefined,
): void => {
  if (nodeEnv === 'production') {
    throw new Error('Refusing to seed demo data: NODE_ENV is production.');
  }
  const host =
    databaseUrl && URL.canParse(databaseUrl)
      ? new URL(databaseUrl).hostname
      : '';
  if (!LOCAL_HOSTS.includes(host)) {
    // The host only: the URL holds the password.
    throw new Error(
      `Refusing to seed demo data: "${host}" is not a local database.`,
    );
  }
};
