"use server";

import { getPrisma } from "@/lib/prisma";
import {
  passwordChangeSchema,
  profileInputSchema,
  fieldErrors,
  type FormState,
} from "@/lib/validation";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { requireAdmin, logoutOtherSessions } from "@/lib/auth/guard";

export async function updateProfileAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const parsed = profileInputSchema.safeParse({ name: formData.get("name") });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted field.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  const prisma = await getPrisma();
  await prisma.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name },
  });

  return { ok: true, message: "Profile updated." };
}

export async function changePasswordAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const parsed = passwordChangeSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  const prisma = await getPrisma();
  const record = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });

  if (!record || !(await verifyPassword(parsed.data.currentPassword, record.passwordHash))) {
    return {
      ok: false,
      message: "Your current password is incorrect.",
      fieldErrors: { currentPassword: "Current password is incorrect." },
    };
  }

  if (await verifyPassword(parsed.data.newPassword, record.passwordHash)) {
    return {
      ok: false,
      message: "Choose a password you have not used before.",
      fieldErrors: { newPassword: "New password must be different from the current one." },
    };
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  await logoutOtherSessions(user.id);

  return { ok: true, message: "Password updated. Other sessions were signed out." };
}
