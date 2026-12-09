"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { PostStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth/guard";
import { postFormDataToInput, postInputSchema, postStatusSchema, fieldErrors, type FormState } from "@/lib/validation";
import { createPost, deletePost, setPostStatus, updatePost } from "@/lib/posts/mutations";
import { NotFoundError, SlugConflictError, ValidationError } from "@/lib/errors";
import { revalidatePublicContentAfterAction } from "@/lib/revalidate";

export type PostActionResult = {
  ok: boolean;
  message: string;
};

function mapPostError(error: unknown, fallback: string): FormState {
  if (error instanceof SlugConflictError) {
    return {
      ok: false,
      message: error.message,
      fieldErrors: { slug: error.message },
    };
  }
  if (error instanceof ValidationError) {
    return {
      ok: false,
      message: error.message,
      fieldErrors: error.fieldErrors,
    };
  }
  if (error instanceof NotFoundError) {
    return { ok: false, message: error.message };
  }
  console.error(fallback, error);
  return { ok: false, message: fallback };
}

function refreshAdminViews(): void {
  revalidatePath("/admin");
  revalidatePath("/admin/posts");
  revalidatePublicContentAfterAction();
}

export async function createPostAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const parsed = postInputSchema.safeParse(postFormDataToInput(formData));

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  let postId: string;
  try {
    const post = await createPost(user.id, parsed.data);
    postId = post.id;
  } catch (error) {
    return mapPostError(error, "The post could not be created. Please try again.");
  }

  refreshAdminViews();
  redirect(`/admin/posts/${postId}/edit?created=1`);
}

export async function updatePostAction(
  postId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const parsed = postInputSchema.safeParse(postFormDataToInput(formData));

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  try {
    await updatePost(postId, parsed.data);
  } catch (error) {
    return mapPostError(error, "The post could not be saved. Please try again.");
  }

  refreshAdminViews();
  revalidatePath(`/admin/posts/${postId}/edit`);
  revalidatePath(`/admin/posts/${postId}/preview`);
  redirect(`/admin/posts/${postId}/edit?saved=1`);
}

export async function setPostStatusAction(
  postId: string,
  status: string,
): Promise<PostActionResult> {
  await requireAdmin();
  const parsed = postStatusSchema.safeParse(status);
  if (!parsed.success) {
    return { ok: false, message: "Invalid post status." };
  }

  try {
    await setPostStatus(postId, parsed.data as PostStatus);
  } catch (error) {
    if (error instanceof NotFoundError) {
      return { ok: false, message: error.message };
    }
    console.error("Failed to update post status", error);
    return { ok: false, message: "The post status could not be updated." };
  }

  refreshAdminViews();
  const labels: Record<PostStatus, string> = {
    DRAFT: "Post moved to drafts.",
    PUBLISHED: "Post published.",
    UNPUBLISHED: "Post unpublished.",
  };
  return { ok: true, message: labels[parsed.data] };
}

export async function deletePostAction(postId: string): Promise<PostActionResult> {
  await requireAdmin();
  try {
    await deletePost(postId);
  } catch (error) {
    if (error instanceof NotFoundError) {
      return { ok: false, message: error.message };
    }
    console.error("Failed to delete post", error);
    return { ok: false, message: "The post could not be deleted." };
  }

  refreshAdminViews();
  return { ok: true, message: "Post deleted." };
}
