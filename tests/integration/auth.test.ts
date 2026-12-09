import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma-node";
import { createAdminUser } from "@/lib/admin/create-admin-user";
import { verifyPassword } from "@/lib/auth/password";
import { consumeRateLimit, resetRateLimit } from "@/lib/auth/rate-limit";
import {
  createSession,
  deleteExpiredSessions,
  resolveSessionToken,
  revokeSessionToken,
} from "@/lib/auth/session-core";
import { resetDatabase } from "../helpers/db";

beforeEach(async () => {
  await resetDatabase();
});

describe("admin accounts and sessions", () => {
  it("creates an admin once and requires explicit password resets", async () => {
    const created = await createAdminUser({
      name: "Editor",
      email: "Admin@Example.com",
      password: "long-enough-password",
    });
    expect(created.email).toBe("admin@example.com");

    await expect(
      createAdminUser({
        name: "Editor",
        email: "admin@example.com",
        password: "another-long-password",
      }),
    ).rejects.toThrow(/already exists/i);

    const updated = await createAdminUser({
      name: "New Editor",
      email: "admin@example.com",
      password: "another-long-password",
      updateExisting: true,
    });
    expect(updated.created).toBe(false);

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: "admin@example.com" },
    });
    expect(user.name).toBe("New Editor");
    expect(await verifyPassword("another-long-password", user.passwordHash)).toBe(true);
    expect(await verifyPassword("long-enough-password", user.passwordHash)).toBe(false);
  });

  it("creates, resolves, and revokes opaque sessions", async () => {
    const admin = await createAdminUser({
      name: "Editor",
      email: "editor@example.com",
      password: "long-enough-password",
    });
    const session = await createSession(admin.id, { userAgent: "vitest" });

    expect(session.token).toMatch(/^[A-Za-z0-9_-]{40,}$/);
    const resolved = await resolveSessionToken(session.token);
    expect(resolved?.id).toBe(admin.id);
    expect(resolved?.email).toBe("editor@example.com");

    const stored = await prisma.session.findFirstOrThrow();
    expect(stored.tokenHash).not.toBe(session.token);

    await revokeSessionToken(session.token);
    expect(await resolveSessionToken(session.token)).toBeNull();
  });

  it("deletes expired sessions", async () => {
    const admin = await createAdminUser({
      name: "Editor",
      email: "editor@example.com",
      password: "long-enough-password",
    });
    const session = await createSession(admin.id);
    await prisma.session.updateMany({
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });

    expect(await resolveSessionToken(session.token)).toBeNull();
    expect(await prisma.session.count()).toBe(0);
    expect(await deleteExpiredSessions()).toBe(0);
  });
});

describe("database-backed rate limiting", () => {
  it("allows up to the limit and blocks the next attempt", async () => {
    const key = "test:login";
    const results = [];
    for (let attempt = 0; attempt < 4; attempt += 1) {
      results.push(await consumeRateLimit(key, 3, 60_000));
    }

    expect(results[0]?.allowed).toBe(true);
    expect(results[2]?.allowed).toBe(true);
    expect(results[3]?.allowed).toBe(false);
    expect(results[3]?.retryAfterSeconds).toBeGreaterThan(0);

    await resetRateLimit(key);
    expect((await consumeRateLimit(key, 3, 60_000)).allowed).toBe(true);
  });

  it("resets the window after expiry", async () => {
    const key = "test:expired";
    await consumeRateLimit(key, 1, 1);
    await new Promise((resolve) => setTimeout(resolve, 10));
    const result = await consumeRateLimit(key, 1, 60_000);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(0);
  });
});
