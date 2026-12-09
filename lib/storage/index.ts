import { randomUUID } from "node:crypto";
import path from "node:path";
import imageSize from "image-size";
import { getEnv } from "@/lib/env";

export class ImageUploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageUploadError";
  }
}

type ImageFormat = "jpeg" | "png" | "gif" | "webp" | "avif";

type R2ObjectBody = {
  body: ReadableStream;
  size: number;
  httpMetadata?: { contentType?: string };
};

type R2BucketLike = {
  put(
    key: string,
    value: Uint8Array,
    options?: {
      httpMetadata?: { contentType?: string; cacheControl?: string };
    },
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectBody | null>;
  delete(key: string): Promise<void>;
};

type WorkerEnv = {
  MEDIA_BUCKET?: R2BucketLike;
};

const MAX_DIMENSION = 12_000;
const ALLOWED_FORMATS = new Set<ImageFormat>(["jpeg", "png", "webp", "avif", "gif"]);

const FORMAT_META: Record<ImageFormat, { extension: string; contentType: string }> = {
  jpeg: { extension: "jpg", contentType: "image/jpeg" },
  png: { extension: "png", contentType: "image/png" },
  webp: { extension: "webp", contentType: "image/webp" },
  avif: { extension: "avif", contentType: "image/avif" },
  gif: { extension: "gif", contentType: "image/gif" },
};

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
};

const MAGIC_NUMBERS: Array<{ format: ImageFormat; test: (buffer: Buffer) => boolean }> = [
  { format: "jpeg", test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    format: "png",
    test: (b) =>
      b.length > 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47 &&
      b[4] === 0x0d &&
      b[5] === 0x0a &&
      b[6] === 0x1a &&
      b[7] === 0x0a,
  },
  {
    format: "gif",
    test: (b) =>
      b.length > 6 &&
      (b.subarray(0, 6).toString() === "GIF87a" || b.subarray(0, 6).toString() === "GIF89a"),
  },
  {
    format: "webp",
    test: (b) =>
      b.length > 12 &&
      b.subarray(0, 4).toString() === "RIFF" &&
      b.subarray(8, 12).toString() === "WEBP",
  },
  {
    format: "avif",
    test: (b) =>
      b.length > 12 &&
      b.subarray(4, 8).toString() === "ftyp" &&
      /avi[fs]/.test(b.subarray(8, 12).toString()),
  },
];

function detectedFormat(buffer: Buffer): ImageFormat | null {
  return MAGIC_NUMBERS.find((entry) => entry.test(buffer))?.format ?? null;
}

function isCloudflareWorker(): boolean {
  return typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
}

function contentTypeForKey(key: string): string {
  return CONTENT_TYPES[path.extname(key).slice(1).toLowerCase()] ?? "application/octet-stream";
}

function generateKey(format: ImageFormat): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}/${month}/${randomUUID()}.${FORMAT_META[format].extension}`;
}

function localPathForKey(key: string): string {
  const env = getEnv();
  const root = path.resolve(env.UPLOAD_DIR);
  const resolved = path.resolve(root, key);
  if (!resolved.startsWith(`${root}${path.sep}`)) {
    throw new ImageUploadError("Invalid image key.");
  }
  return resolved;
}

async function getR2Bucket(): Promise<R2BucketLike> {
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const { env } = await getCloudflareContext({ async: true });
  const bucket = (env as unknown as WorkerEnv).MEDIA_BUCKET;
  if (!bucket) {
    throw new ImageUploadError("The Cloudflare R2 binding MEDIA_BUCKET is not configured.");
  }
  return bucket;
}

let s3Client: import("@aws-sdk/client-s3").S3Client | undefined;

async function putToS3(key: string, body: Uint8Array, contentType: string): Promise<void> {
  const env = getEnv();
  if (!env.S3_BUCKET) throw new ImageUploadError("S3 storage is not configured.");
  const { PutObjectCommand, S3Client } = await import("@aws-sdk/client-s3");
  s3Client ??= new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT || undefined,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID ?? "",
      secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? "",
    },
  });
  await s3Client.send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: `uploads/${key}`,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
}

async function deleteFromS3(key: string): Promise<void> {
  const env = getEnv();
  if (!env.S3_BUCKET) return;
  const { DeleteObjectCommand, S3Client } = await import("@aws-sdk/client-s3");
  s3Client ??= new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT || undefined,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID ?? "",
      secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? "",
    },
  });
  await s3Client.send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: `uploads/${key}` }));
}

export async function saveUploadedImage(file: File): Promise<{ key: string; url: string }> {
  const env = getEnv();

  if (!file || typeof file === "string") {
    throw new ImageUploadError("Choose an image to upload.");
  }
  if (file.size <= 0) {
    throw new ImageUploadError("The uploaded file is empty.");
  }
  if (file.size > env.MAX_UPLOAD_BYTES) {
    const maxMb = Math.round((env.MAX_UPLOAD_BYTES / (1024 * 1024)) * 10) / 10;
    throw new ImageUploadError(`Images must be ${maxMb} MB or smaller.`);
  }

  const raw = Buffer.from(await file.arrayBuffer());
  const format = detectedFormat(raw);
  if (!format || !ALLOWED_FORMATS.has(format)) {
    throw new ImageUploadError("Only JPEG, PNG, WebP, AVIF, or GIF images are supported.");
  }

  try {
    const dimensions = imageSize(raw);
    if (!dimensions.width || !dimensions.height) {
      throw new ImageUploadError("The image dimensions could not be read.");
    }
    if (dimensions.width > MAX_DIMENSION || dimensions.height > MAX_DIMENSION) {
      throw new ImageUploadError(`Images must be ${MAX_DIMENSION}px or smaller on each side.`);
    }
  } catch (error) {
    if (error instanceof ImageUploadError) throw error;
    throw new ImageUploadError("The file could not be processed as an image.");
  }

  const key = generateKey(format);
  const contentType = FORMAT_META[format].contentType;

  if (env.STORAGE_DRIVER === "r2") {
    const bucket = await getR2Bucket();
    await bucket.put(`uploads/${key}`, raw, {
      httpMetadata: {
        contentType,
        cacheControl: "public, max-age=31536000, immutable",
      },
    });
    return { key, url: `/uploads/${key}` };
  }

  if (env.STORAGE_DRIVER === "s3") {
    await putToS3(key, raw, contentType);
    const publicBase = (env.S3_PUBLIC_URL ?? "").replace(/\/+$/, "");
    return { key, url: `${publicBase}/uploads/${key}` };
  }

  if (isCloudflareWorker()) {
    throw new ImageUploadError("The local file system is unavailable on Cloudflare Workers.");
  }

  const { mkdir, writeFile } = await import("node:fs/promises");
  const destination = localPathForKey(key);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, raw, { mode: 0o644 });
  return { key, url: `/uploads/${key}` };
}

export async function deleteStoredImage(key: string | null | undefined): Promise<void> {
  if (!key || key.startsWith("/") || key.includes("..")) return;
  const env = getEnv();

  try {
    if (env.STORAGE_DRIVER === "r2") {
      const bucket = await getR2Bucket();
      await bucket.delete(`uploads/${key}`);
      return;
    }

    if (env.STORAGE_DRIVER === "s3") {
      await deleteFromS3(key);
      return;
    }

    if (isCloudflareWorker()) return;

    const { unlink } = await import("node:fs/promises");
    const target = localPathForKey(key);
    await unlink(target);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return;
    console.error("Failed to delete stored image", key, error);
  }
}

export type StoredImage = {
  body: Uint8Array | ReadableStream;
  contentType: string;
  size?: number;
};

export async function readStoredImage(key: string): Promise<StoredImage | null> {
  if (!key || key.startsWith("/") || key.includes("..")) return null;
  const env = getEnv();

  if (env.STORAGE_DRIVER === "r2") {
    try {
      const bucket = await getR2Bucket();
      const object = await bucket.get(`uploads/${key}`);
      if (!object) return null;
      return {
        body: object.body,
        contentType: object.httpMetadata?.contentType ?? contentTypeForKey(key),
        size: object.size,
      };
    } catch {
      return null;
    }
  }

  if (env.STORAGE_DRIVER !== "local") return null;

  let target: string;
  try {
    target = localPathForKey(key);
  } catch {
    return null;
  }

  try {
    const { lstat, readFile } = await import("node:fs/promises");
    const stats = await lstat(target);
    if (!stats.isFile()) return null;
    const buffer = await readFile(target);
    return {
      body: buffer,
      contentType: contentTypeForKey(key),
      size: buffer.byteLength,
    };
  } catch {
    return null;
  }
}
