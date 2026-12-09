import { z } from "zod";

const booleanFromString = z
  .enum(["true", "false", "1", "0"])
  .optional()
  .transform((value) => value === "true" || value === "1");

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.string().min(1).optional(),
    APP_URL: z.url().default("http://localhost:3000"),
    SESSION_SECRET: z
      .string()
      .min(32, "SESSION_SECRET must contain at least 32 characters"),
    SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
    STORAGE_DRIVER: z.enum(["local", "s3", "r2"]).default("local"),
    UPLOAD_DIR: z.string().min(1).default("./public/uploads"),
    MAX_UPLOAD_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .max(20 * 1024 * 1024)
      .default(5 * 1024 * 1024),
    S3_ENDPOINT: z.string().optional(),
    S3_REGION: z.string().optional(),
    S3_BUCKET: z.string().optional(),
    S3_ACCESS_KEY_ID: z.string().optional(),
    S3_SECRET_ACCESS_KEY: z.string().optional(),
    S3_PUBLIC_URL: z.string().optional(),
    S3_FORCE_PATH_STYLE: booleanFromString,
  })
  .superRefine((value, ctx) => {
    if (value.STORAGE_DRIVER !== "s3") return;
    const required = [
      ["S3_REGION", value.S3_REGION],
      ["S3_BUCKET", value.S3_BUCKET],
      ["S3_ACCESS_KEY_ID", value.S3_ACCESS_KEY_ID],
      ["S3_SECRET_ACCESS_KEY", value.S3_SECRET_ACCESS_KEY],
      ["S3_PUBLIC_URL", value.S3_PUBLIC_URL],
    ] as const;
    for (const [field, current] of required) {
      if (!current) {
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: `${field} is required when STORAGE_DRIVER=s3`,
        });
      }
    }
    if (value.S3_PUBLIC_URL) {
      const parsed = z.url().safeParse(value.S3_PUBLIC_URL);
      if (!parsed.success) {
        ctx.addIssue({
          code: "custom",
          path: ["S3_PUBLIC_URL"],
          message: "S3_PUBLIC_URL must be a valid URL",
        });
      }
    }
  });

export type ServerEnv = z.infer<typeof envSchema>;

let cachedEnv: ServerEnv | undefined;

export function getEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetEnvCacheForTests(): void {
  cachedEnv = undefined;
}
