import { config } from 'dotenv';
import { defineConfig } from 'prisma/config';

// Load .env first, then fall back to .env.dev
config({ path: '.env' });
config({ path: '.env.dev' });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: process.env.DATABASE_URL!,
  },
});
