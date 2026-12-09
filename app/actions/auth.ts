"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getPrisma } from "@/lib/prisma";
import { loginSchema, type FormState } from "@/lib/validation";
import { verifyDummyPassword, verifyPassword } from "@/lib/auth/password";
import { consumeRateLimit, resetRateLimit, cleanupRateLimits } from "@/lib/auth/rate-limit";
import {
  createSession,
  deleteExpiredSessions,
  revokeSessionToken,
} from "@/lib/auth/session-core";
import {
  setSessionCookie,
  clearSessionCookie,
  getSessionTokenFromCookies,
} from "@/lib/auth/guard";
import { getClientIp, getUserAgent } from "@/lib/request";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function safeAdminNext(value: FormDataEntryValue | null): string {
  const path = typeof value === "string" ? value : "";
  if (path.startsWith("/admin") && !path.startsWith("//") && !path.includes("\\")) {
    return path;
  }
  return "/admin";
}

function isRedirectError(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === "object" &&
      "digest" in error &&
      typeof (error as { digest?: unknown }).digest === "string" &&
      (error as { digest: string }).digest.startsWith("NEXT_REDIRECT"),
  );
}

export async function loginAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Enter a valid email address and password.",
      fieldErrors: {
        email: "Enter a valid email address.",
        password: "Password is required.",
      },
    };
  }

  const { email, password } = parsed.data;
  const requestHeaders = await headers();
  const ip = getClientIp(requestHeaders);
  const userAgent = getUserAgent(requestHeaders);

  try {
    const ipLimit = await consumeRateLimit(`login:ip:${ip}`, 30, LOGIN_WINDOW_MS);
    const identityLimit = await consumeRateLimit(`login:id:${ip}:${email}`, 5, LOGIN_WINDOW_MS);

    if (!ipLimit.allowed || !identityLimit.allowed) {
      const retryAfter = Math.max(ipLimit.retryAfterSeconds, identityLimit.retryAfterSeconds);
      const minutes = Math.max(1, Math.ceil(retryAfter / 60));
      return {
        ok: false,
        message: `Too many sign-in attempts. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
      };
    }

    const prisma = await getPrisma();
    const user = await prisma.user.findUnique({ where: { email } });

    let passwordValid = false;
    if (user) {
      passwordValid = await verifyPassword(password, user.passwordHash);
    } else {
      await verifyDummyPassword(password);
    }

    if (!user || !passwordValid || user.role !== "ADMIN") {
      console.warn(`Failed admin login attempt from ${ip}`);
      return { ok: false, message: "Invalid email address or password." };
    }

    const { token, expiresAt } = await createSession(user.id, { ipAddress: ip, userAgent });
    await setSessionCookie(token, expiresAt);

    await Promise.all([
      resetRateLimit(`login:ip:${ip}`),
      resetRateLimit(`login:id:${ip}:${email}`),
      deleteExpiredSessions(),
      cleanupRateLimits(),
    ]);

    redirect(safeAdminNext(formData.get("next")));
  } catch (error) {
    if (isRedirectError(error)) throw error;
    console.error("Login failed", error);
    return {
      ok: false,
      message: "Unable to sign in right now. Please try again shortly.",
    };
  }
}

export async function logoutAction(): Promise<void> {
  const token = await getSessionTokenFromCookies();
  if (token) await revokeSessionToken(token);
  await clearSessionCookie();
  redirect("/admin/login");
}
