import type { NextRequest } from "next/server";
import { authenticateRequest, isSameOriginRequest } from "@/lib/auth/guard";
import { consumeRateLimit } from "@/lib/auth/rate-limit";
import { getEnv } from "@/lib/env";
import { ImageUploadError, saveUploadedImage } from "@/lib/storage";
import { jsonError, jsonOk } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REQUEST_OVERHEAD_BYTES = 1024 * 1024;

export async function POST(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) return jsonError("Authentication required.", 401);
  if (user.role !== "ADMIN") return jsonError("Forbidden.", 403);
  if (!isSameOriginRequest(request)) return jsonError("Invalid request origin.", 403);

  const env = getEnv();
  const contentLength = Number.parseInt(request.headers.get("content-length") ?? "0", 10);
  if (Number.isFinite(contentLength) && contentLength > env.MAX_UPLOAD_BYTES + REQUEST_OVERHEAD_BYTES) {
    return jsonError("The upload is too large.", 413);
  }

  const limit = await consumeRateLimit(`upload:${user.id}`, 60, 60 * 60 * 1000);
  if (!limit.allowed) {
    return jsonError("Too many uploads. Please try again later.", 429);
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return jsonError("Choose an image file to upload.", 400);
    }
    const stored = await saveUploadedImage(file);
    return jsonOk({ data: stored }, 201);
  } catch (error) {
    if (error instanceof ImageUploadError) return jsonError(error.message, 400);
    console.error("Image upload failed", error);
    return jsonError("The image could not be uploaded.", 500);
  }
}
