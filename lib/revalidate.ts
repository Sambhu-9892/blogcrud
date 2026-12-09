import { revalidatePath, revalidateTag, updateTag } from "next/cache";
import { POSTS_CACHE_TAG } from "@/lib/posts/cached";

function safeRevalidate(action: () => void, label: string): void {
  try {
    action();
  } catch (error) {
    if (process.env.NODE_ENV !== "test") {
      console.error(`Cache revalidation failed: ${label}`, error);
    }
  }
}

export function revalidatePublicContentAfterAction(): void {
  safeRevalidate(() => updateTag(POSTS_CACHE_TAG), "updateTag(published-posts)");
  safeRevalidate(() => revalidatePath("/", "layout"), "revalidatePath(/)");
}

export function revalidatePublicContentAfterApiWrite(): void {
  safeRevalidate(
    () => revalidateTag(POSTS_CACHE_TAG, { expire: 0 }),
    "revalidateTag(published-posts)",
  );
  safeRevalidate(() => revalidatePath("/", "layout"), "revalidatePath(/)");
}
