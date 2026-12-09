import { z } from "zod";
import { isValidSlug, slugify } from "@/lib/slug";
import { sanitizedTextLength } from "@/lib/sanitize";

export const POST_STATUSES = ["DRAFT", "PUBLISHED", "UNPUBLISHED"] as const;
export const postStatusSchema = z.enum(POST_STATUSES);

const slugSchema = z
  .string()
  .trim()
  .min(1, "Slug is required.")
  .max(96, "Slug must be 96 characters or fewer.")
  .refine(isValidSlug, "Use lowercase letters, numbers, and single hyphens only.");

const optionalImageUrl = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) => value === "" || value.startsWith("/") || /^https?:\/\//i.test(value),
    "Image URL must be a relative path or an http(s) URL.",
  )
  .optional()
  .transform((value) => (value ? value : null));

export const postInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(160, "Title must be 160 characters or fewer."),
  slug: slugSchema,
  excerpt: z
    .string()
    .trim()
    .min(10, "Excerpt must be at least 10 characters.")
    .max(320, "Excerpt must be 320 characters or fewer."),
  content: z
    .string()
    .min(1, "Content is required.")
    .max(250_000, "Content is too long.")
    .refine((value) => sanitizedTextLength(value) >= 10, "Content must be at least 10 characters."),
  featuredImage: optionalImageUrl,
  featuredImageKey: z
    .string()
    .trim()
    .max(512)
    .optional()
    .transform((value) => (value ? value : null)),
  status: postStatusSchema.default("DRAFT"),
  categoryIds: z.array(z.string().min(1)).max(8, "Choose at most 8 categories.").default([]),
  tags: z
    .array(z.string().trim().min(1).max(40).regex(/^[^,]+$/, "Tags cannot contain commas."))
    .max(12, "Use at most 12 tags.")
    .default([])
    .transform((tags) => {
      const unique = new Map<string, string>();
      for (const tag of tags) {
        const slug = slugify(tag);
        if (slug && !unique.has(slug)) unique.set(slug, tag);
      }
      return [...unique.values()];
    }),
});

export type PostInput = z.infer<typeof postInputSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  password: z.string().min(1, "Password is required.").max(128),
});

export const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters.")
    .max(60),
  slug: z
    .string()
    .trim()
    .max(96)
    .refine((value) => value === "" || isValidSlug(value), "Use a valid slug.")
    .optional()
    .default(""),
  description: z
    .string()
    .trim()
    .max(300, "Description must be 300 characters or fewer.")
    .optional()
    .default(""),
});

export const tagInputSchema = z.object({
  name: z.string().trim().min(1, "Tag name is required.").max(40),
  slug: z
    .string()
    .trim()
    .max(96)
    .refine((value) => value === "" || isValidSlug(value), "Use a valid slug.")
    .optional()
    .default(""),
});

export const profileInputSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password.").max(128),
    newPassword: z
      .string()
      .min(12, "New password must be at least 12 characters.")
      .max(128, "New password must be 128 characters or fewer."),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "form";
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export function splitTags(value: string): string[] {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export function postFormDataToInput(formData: FormData) {
  return {
    title: String(formData.get("title") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    excerpt: String(formData.get("excerpt") ?? ""),
    content: String(formData.get("content") ?? ""),
    featuredImage: String(formData.get("featuredImage") ?? ""),
    featuredImageKey: String(formData.get("featuredImageKey") ?? ""),
    status: String(formData.get("status") ?? "DRAFT"),
    categoryIds: formData.getAll("categoryIds").map(String).filter(Boolean),
    tags: splitTags(String(formData.get("tags") ?? "")),
  };
}

export type FormState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
};

export const emptyFormState: FormState = { ok: false };
