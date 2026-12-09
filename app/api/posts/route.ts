import type { NextRequest } from "next/server";
import { authenticateRequest, isSameOriginRequest } from "@/lib/auth/guard";
import { createPost } from "@/lib/posts/mutations";
import { listPublishedPosts } from "@/lib/posts/queries";
import { fieldErrors, postInputSchema } from "@/lib/validation";
import { SlugConflictError, ValidationError } from "@/lib/errors";
import { jsonError, jsonOk } from "@/lib/api";
import { revalidatePublicContentAfterApiWrite } from "@/lib/revalidate";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const pageRaw = Number.parseInt(params.get("page") ?? "1", 10);
  const result = await listPublishedPosts({
    page: Number.isFinite(pageRaw) ? pageRaw : 1,
    perPage: 9,
    q: params.get("q")?.slice(0, 100) || undefined,
    category: params.get("category")?.slice(0, 96) || undefined,
    tag: params.get("tag")?.slice(0, 96) || undefined,
  });

  return jsonOk({
    data: result.posts,
    meta: {
      page: result.page,
      perPage: result.perPage,
      total: result.total,
      totalPages: result.totalPages,
    },
  });
}

export async function POST(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) return jsonError("Authentication required.", 401);
  if (user.role !== "ADMIN") return jsonError("Forbidden.", 403);
  if (!isSameOriginRequest(request)) return jsonError("Invalid request origin.", 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }

  const parsed = postInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 422, { fieldErrors: fieldErrors(parsed.error) });
  }

  try {
    const post = await createPost(user.id, parsed.data);
    revalidatePublicContentAfterApiWrite();
    return jsonOk({ data: post }, 201);
  } catch (error) {
    if (error instanceof SlugConflictError) {
      return jsonError(error.message, 409, { fieldErrors: { slug: error.message } });
    }
    if (error instanceof ValidationError) {
      return jsonError(error.message, 422, { fieldErrors: error.fieldErrors });
    }
    console.error("API create post failed", error);
    return jsonError("The post could not be created.", 500);
  }
}
