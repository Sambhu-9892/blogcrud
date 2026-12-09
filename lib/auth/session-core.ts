import { createHmac, randomBytes } from "node:crypto";
import type { Role } from "@prisma/client";
import { getEnv } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";

export { SESSION_COOKIE_NAME };
const TOKEN_BYTES = 32;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
};

type SessionMeta = {
  ipAddress?: string | null;
  userAgent?: string | null;
};

function hashToken(token: string): string {
  const env = getEnv();
  return createHmac("sha256", env.SESSION_SECRET).update(token).digest("hex");
}

function sessionCookieName(): string {
  return SESSION_COOKIE_NAME;
}

export function getSessionExpiry(): Date {
  const env = getEnv();
  return new Date(Date.now() + env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
}

export async function createSession(
  userId: string,
  meta: SessionMeta = {},
): Promise<{ token: string; expiresAt: Date }> {
  const prisma = await getPrisma();
  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  const expiresAt = getSessionExpiry();

  await prisma.session.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      expiresAt,
      ipAddress: meta.ipAddress?.slice(0, 100) ?? null,
      userAgent: meta.userAgent?.slice(0, 512) ?? null,
    },
  });

  return { token, expiresAt };
}

export async function resolveSessionToken(token: string): Promise<SessionUser | null> {
  if (!token || token.length > 200) return null;
  const prisma = await getPrisma();

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
        },
      },
    },
  });

  if (!session) return null;

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }

  if (Date.now() - session.lastUsedAt.getTime() > 60 * 60 * 1000) {
    await prisma.session
      .update({ where: { id: session.id }, data: { lastUsedAt: new Date() } })
      .catch(() => undefined);
  }

  return session.user;
}

export async function revokeSessionToken(token: string): Promise<void> {
  if (!token) return;
  const prisma = await getPrisma();
  await prisma.session
    .deleteMany({ where: { tokenHash: hashToken(token) } })
    .catch(() => undefined);
}

export async function revokeOtherSessions(userId: string, currentToken: string): Promise<void> {
  const prisma = await getPrisma();
  await prisma.session.deleteMany({
    where: {
      userId,
      tokenHash: { not: hashToken(currentToken) },
    },
  });
}

export async function revokeAllSessions(userId: string): Promise<void> {
  const prisma = await getPrisma();
  await prisma.session.deleteMany({ where: { userId } });
}

export async function deleteExpiredSessions(): Promise<number> {
  const prisma = await getPrisma();
  const result = await prisma.session.deleteMany({
    where: { expiresAt: { lte: new Date() } },
  });
  return result.count;
}

export function getSessionCookieOptions(expiresAt: Date) {
  return {
    name: sessionCookieName(),
    httpOnly: true,
    secure: getEnv().APP_URL.startsWith("https://"),
    sameSite: "lax" as const,
    path: "/",
    expires: expiresAt,
  };
}
