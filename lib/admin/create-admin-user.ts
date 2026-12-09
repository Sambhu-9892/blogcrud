import { z } from "zod";
import { getPrisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";

const adminInputSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  password: z
    .string()
    .min(12, "Password must be at least 12 characters.")
    .max(128, "Password must be 128 characters or fewer.")
    .refine((value) => value !== "password1234", "Choose a stronger password."),
});

export async function createAdminUser(input: {
  name: string;
  email: string;
  password: string;
  updateExisting?: boolean;
  allowWeakForUpdate?: boolean;
}): Promise<{ id: string; email: string; created: boolean }> {
  const parsed = adminInputSchema.safeParse({
    name: input.name,
    email: input.email,
    password: input.password,
  });

  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => issue.message).join(" ");
    throw new Error(message);
  }

  const prisma = await getPrisma();
  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });

  if (existing) {
    if (!input.updateExisting) {
      throw new Error(
        `An account with ${parsed.data.email} already exists. Set ADMIN_UPDATE_EXISTING=true to reset its password.`,
      );
    }
    const passwordHash = await hashPassword(parsed.data.password);
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        name: parsed.data.name,
        passwordHash,
        role: "ADMIN",
      },
    });
    return { id: existing.id, email: parsed.data.email, created: false };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      role: "ADMIN",
    },
    select: { id: true, email: true },
  });

  return { id: user.id, email: user.email, created: true };
}
