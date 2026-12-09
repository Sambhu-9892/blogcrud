import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  resolveSessionToken,
  revokeSessionToken,
  revokeOtherSessions,
  type SessionUser,
} from "@/lib/auth/session-core";

export async function getCurrentUser(): Promise<SessionUser | null> {
  return getCurrentUserCached();
}

const getCurrentUserCached = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return resolveSessionToken(token);
});

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "ADMIN") redirect("/");
  return user;
}

export async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set({ ...getSessionCookieOptions(expiresAt), value: token });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set({ ...getSessionCookieOptions(new Date(0)), value: "" });
}

export async function getSessionTokenFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export async function logoutCurrentSession(): Promise<void> {
  const token = await getSessionTokenFromCookies();
  if (token) await revokeSessionToken(token);
  await clearSessionCookie();
}

export async function logoutOtherSessions(userId: string): Promise<void> {
  const token = await getSessionTokenFromCookies();
  if (token) await revokeOtherSessions(userId, token);
}

export async function authenticateRequest(request: NextRequest): Promise<SessionUser | null> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return resolveSessionToken(token);
}

export function isSameOriginRequest(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    return false;
  }

  const allowedOrigins = new Set([new URL(request.url).origin]);
  try {
    allowedOrigins.add(new URL(getEnv().APP_URL).origin);
  } catch {
    // Invalid APP_URL is caught by environment validation elsewhere.
  }

  return allowedOrigins.has(originUrl.origin);
}
