import { execFileSync } from "node:child_process";
import path from "node:path";
import { config } from "dotenv";

export default function globalSetup() {
  if (process.env.npm_lifecycle_event === "test:unit") return;

  config({ path: ".env.test", override: true });

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is missing from .env.test.");

  const databaseName = new URL(databaseUrl).pathname.replace(/^\//, "");
  if (!databaseName.endsWith("_test")) {
    throw new Error(`Refusing to run tests against non-test database "${databaseName}".`);
  }

  execFileSync(process.platform === "win32" ? "npx.cmd" : "npx", ["prisma", "migrate", "deploy"], {
    cwd: path.resolve(__dirname, ".."),
    env: process.env,
    stdio: "inherit",
  });
}
