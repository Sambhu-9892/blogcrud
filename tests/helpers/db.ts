import { prisma } from "@/lib/prisma-node";

export async function resetDatabase(): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "PostTag", "PostCategory", "Post", "Tag", "Category", "Session", "RateLimitBucket", "User" RESTART IDENTITY CASCADE',
  );
}
