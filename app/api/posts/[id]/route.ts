import type { NextRequest } from "next/server";
import { authenticateRequest, isSameOriginRequest } from "@/lib/auth/guard";
import { deletePost, setPostStatus, updatePost } from "@/lib/posts/mutations";
import { getAdminPostById } from "@/lib/posts/queries";
import { fieldErrors, postInputSchema, postStatusSchema } from "@/lib/validation";
import { NotFoundError, SlugConflictError, ValidationError } from "@/lib/errors";
import { jsonError, jsonOk } from "@/lib/api";
import { revalidatePublicContentAfterApiWrite } from "@/lib/revalidate";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const user = await authenticateRequest(request);
  const post = await getAdminPostById(id);

  const isPubliclyVisible =
    post?.status === "PUBLISHED" &&
    post.publishedAt !== null &&
    post.publishedAt.getTime() <= Date.now();

  if (!post || (!isPubliclyVisible && !user)) {
    return jsonError("Post not found.", 404);
  }

  if (post.status !== "PUBLISHED") {
    return jsonOk({ data: post });
  }

  return jsonOk({ data: post });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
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

  const identity = body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  if (identity && ("status" in identity) && Object.keys(identity).length === 1) {
    const statusParsed = postStatusSchema.safeParse(identity.status);
    if (!statusParsed.success) return jsonError("Invalid status.", 422);
    try {
      const post = await setPostStatus(id, statusParsed.data);
      revalidatePublicContentAfterApiWrite();
      return jsonOk({ data: post });
    } catch (error) {
      if (error instanceof NotFoundError) return jsonError(error.message, 404);
      console.error("API status update failed", error);
      return jsonError("The post status could not be updated.", 500);
    }
  }

  const parsed = postInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Validation failed.", 422, { fieldErrors: fieldErrors(parsed.error) });
  }

  try {
    const post = await updatePost(id, parsed.data);
    revalidatePublicContentAfterApiWrite();
    return jsonOk({ data: post });
  } catch (error) {
    if (error instanceof NotFoundError) return jsonError(error.message, 404);
    if (error instanceof SlugConflictError) {
      return jsonError(error.message, 409, { fieldErrors: { slug: error.message } });
    }
    if (error instanceof ValidationError) {
      return jsonError(error.message, 422, { fieldErrors: error.fieldErrors });
    }
    console.error("API update post failed", error);
    return jsonError("The post could not be updated.", 500);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const user = await authenticateRequest(request);
  if (!user) return jsonError("Authentication required.", 401);
  if (user.role !== "ADMIN") return jsonError("Forbidden.", 403);
  if (!isSameOriginRequest(request)) return jsonError("Invalid request origin.", 403);

  try {
    await deletePost(id);
    revalidatePublicContentAfterApiWrite();
    return jsonOk({ data: { id } });
  } catch (error) {
    if (error instanceof NotFoundError) return jsonError(error.message, 404);
    console.error("API delete post failed", error);
    return jsonError("The post could not be deleted.", 500);
  }
}
