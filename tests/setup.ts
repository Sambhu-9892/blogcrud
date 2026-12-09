import { config } from "dotenv";
config({ path: ".env.test", override: true });

import { afterAll } from "vitest";

afterAll(async () => {
  const { prisma } = await import("@/lib/prisma-node");
  await prisma.$disconnect();
});
