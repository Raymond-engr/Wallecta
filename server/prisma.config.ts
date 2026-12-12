import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// DATABASE_URL may be unset: `prisma generate` and `validate` never connect.
// Under NODE_ENV=test the test database is used, as src/config/env.ts does.
const url =
  process.env['NODE_ENV'] === 'test'
    ? process.env['TEST_DATABASE_URL']
    : process.env['DATABASE_URL'];

export default defineConfig({
  schema: 'prisma/schema',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: { url: url ?? '' },
});
