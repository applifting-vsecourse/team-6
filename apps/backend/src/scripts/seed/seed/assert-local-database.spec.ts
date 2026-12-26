import { assertLocalDatabase } from './assert-local-database';

const url = (host: string): string =>
  `postgresql://user:s3cret@${host}:5432/kvintet`;

describe('assertLocalDatabase', () => {
  it.each(['localhost', '127.0.0.1', '[::1]'])('lets %s through', (host) => {
    expect(() => assertLocalDatabase(url(host), 'development')).not.toThrow();
  });

  it.each([
    ['the deployed database', url('db'), undefined],
    ['a remote host', url('db.example.com'), 'development'],
    ['a host that only starts like a local one', url('localhost.evil.com'), ''],
    ['production, even on localhost', url('localhost'), 'production'],
    ['a missing URL', undefined, 'development'],
  ])('refuses %s', (_name, databaseUrl, nodeEnv) => {
    expect(() => assertLocalDatabase(databaseUrl, nodeEnv)).toThrow(
      'Refusing to seed demo data',
    );
  });

  it('never prints the password', () => {
    expect(() => assertLocalDatabase(url('db'), 'development')).not.toThrow(
      /s3cret/,
    );
  });
});
