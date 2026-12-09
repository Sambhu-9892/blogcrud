import { getPrisma } from "@/lib/prisma";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  resetAt: Date;
};

export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const prisma = await getPrisma();
  const resetAt = new Date(Date.now() + windowMs);
  const rows = await prisma.$queryRaw<Array<{ count: number; resetAt: Date }>>`
    INSERT INTO "RateLimitBucket" ("key", "count", "resetAt")
    VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "RateLimitBucket"."resetAt" <= NOW() THEN 1
        ELSE "RateLimitBucket"."count" + 1
      END,
      "resetAt" = CASE
        WHEN "RateLimitBucket"."resetAt" <= NOW() THEN ${resetAt}
        ELSE "RateLimitBucket"."resetAt"
      END
    RETURNING "count", "resetAt";
  `;

  const row = rows[0];
  if (!row) {
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0, resetAt };
  }

  const retryAfterSeconds = Math.max(
    0,
    Math.ceil((row.resetAt.getTime() - Date.now()) / 1000),
  );

  return {
    allowed: row.count <= limit,
    remaining: Math.max(0, limit - row.count),
    retryAfterSeconds,
    resetAt: row.resetAt,
  };
}

export async function resetRateLimit(key: string): Promise<void> {
  const prisma = await getPrisma();
  await prisma.rateLimitBucket.deleteMany({ where: { key } }).catch(() => undefined);
}

export async function cleanupRateLimits(): Promise<void> {
  const prisma = await getPrisma();
  await prisma.rateLimitBucket
    .deleteMany({ where: { resetAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } } })
    .catch(() => undefined);
}
