import { NestFactory } from '@nestjs/core';
import { SeedModule } from './seed.module';
import { SeedService } from './seed.service';
import { assertLocalDatabase } from './seed/assert-local-database';

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
async function main() {
  // Before anything connects; PrismaService reads the same variable.
  assertLocalDatabase(process.env.DATABASE_URL, process.env.NODE_ENV);
  const app = await NestFactory.createApplicationContext(SeedModule);
  const seedService = app.get(SeedService);
  try {
    await seedService.run(process.argv[2] === 'venues' ? 'venues' : undefined);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
