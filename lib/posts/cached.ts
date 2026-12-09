import { unstable_cache } from "next/cache";
import {
  getPublishedPostBySlug,
  listCategoriesWithCounts,
  listPublishedPosts,
  listTagsWithCounts,
} from "@/lib/posts/queries";

export const POSTS_CACHE_TAG = "published-posts";
const REVALIDATE_SECONDS = 300;

export const getCachedPublishedPosts = unstable_cache(
  async (params: { page?: number; q?: string; category?: string; tag?: string }) =>
    listPublishedPosts(params),
  ["published-posts-list"],
  { tags: [POSTS_CACHE_TAG], revalidate: REVALIDATE_SECONDS },
);

export const getCachedPublishedPostBySlug = unstable_cache(
  async (slug: string) => getPublishedPostBySlug(slug),
  ["published-post-by-slug"],
  { tags: [POSTS_CACHE_TAG], revalidate: REVALIDATE_SECONDS },
);

export const getCachedCategoriesWithCounts = unstable_cache(
  async () => listCategoriesWithCounts(),
  ["published-categories"],
  { tags: [POSTS_CACHE_TAG], revalidate: REVALIDATE_SECONDS },
);

export const getCachedTagsWithCounts = unstable_cache(
  async () => listTagsWithCounts(),
  ["published-tags"],
  { tags: [POSTS_CACHE_TAG], revalidate: REVALIDATE_SECONDS },
);
