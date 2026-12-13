import { PrismaService } from '@/core/prisma/prisma.service';

describe('database schema', () => {
  const prisma = new PrismaService();

  afterAll(() => prisma.$disconnect());

  it('has an index that starts with the columns of every foreign key', async () => {
    const withoutIndex = await prisma.$queryRaw<{ name: string }[]>`
      SELECT fk.conname::text AS name
      FROM pg_constraint fk
      WHERE fk.contype = 'f'
        AND fk.connamespace = current_schema()::regnamespace
        AND NOT EXISTS (
          SELECT 1 FROM pg_index i
          WHERE i.indrelid = fk.conrelid
            AND (i.indkey::int2[])[0:cardinality(fk.conkey) - 1] @> fk.conkey
        )`;

    expect(withoutIndex.map(({ name }) => name)).toEqual([]);
  });
});
