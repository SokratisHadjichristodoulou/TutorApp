import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// ENV_FILE lets the same command target production: ENV_FILE=.env.production.local npm run db:migrate
config({ path: process.env.ENV_FILE ?? ".env.local" });

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
