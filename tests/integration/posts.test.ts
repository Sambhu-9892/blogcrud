import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma-node";
import { createAdminUser } from "@/lib/admin/create-admin-user";
import { SlugConflictError, ValidationError } from "@/lib/errors";
import {
  getPublishedPostBySlug,
  listPublishedPosts,
} from "@/lib/posts/queries";
import {
  createPost,
  deletePost,
  setPostStatus,
  updatePost,
} from "@/lib/posts/mutations";
import type { PostInput } from "@/lib/validation";
import { resetDatabase } from "../helpers/db";

let authorId: string;
let categoryId: string;
let secondaryCategoryId: string;

function postInput(overrides: Partial<PostInput> = {}): PostInput {
  return {
    title: "A Testable Story",
    slug: "a-testable-story",
    excerpt: "An excerpt long enough to satisfy validation.",
    content: "<p>This story contains enough content for the public site.</p>",
    featuredImage: null,
    featuredImageKey: null,
    status: "DRAFT",
    categoryIds: [],
    tags: [],
    ...overrides,
  };
}

beforeEach(async () => {
  await resetDatabase();
  const admin = await createAdminUser({
    name: "Test Editor",
    email: "editor@example.com",
    password: "test-password-that-is-long-enough",
  });
  authorId = admin.id;
  const category = await prisma.category.create({
    data: { name: "Design", slug: "design", description: "Design writing." },
  });
  categoryId = category.id;
  const secondary = await prisma.category.create({
    data: { name: "Craft", slug: "craft" },
  });
  secondaryCategoryId = secondary.id;
});

describe("post visibility and lifecycle", () => {
  it("shows only published posts to the public and hides drafts", async () => {
    const published = await createPost(
      authorId,
      postInput({ title: "Published Story", slug: "published-story", status: "PUBLISHED" }),
    );
    const draft = await createPost(
      authorId,
      postInput({ title: "Draft Story", slug: "draft-story" }),
    );

    const list = await listPublishedPosts();
    expect(list.total).toBe(1);
    expect(list.posts[0]?.slug).toBe(published.slug);
    expect(await getPublishedPostBySlug(draft.slug)).toBeNull();

    await setPostStatus(draft.id, "PUBLISHED");
    expect((await listPublishedPosts()).total).toBe(2);
    expect(await getPublishedPostBySlug(draft.slug)).not.toBeNull();

    await setPostStatus(draft.id, "UNPUBLISHED");
    expect(await getPublishedPostBySlug(draft.slug)).toBeNull();
    expect((await listPublishedPosts()).total).toBe(1);
  });

  it("sanitizes content and persists taxonomy", async () => {
    const post = await createPost(
      authorId,
      postInput({
        title: "Safe HTML",
        slug: "safe-html",
        content:
          '<p>Hello <script>alert("xss")</script><strong>world</strong> with enough words here.</p>',
        categoryIds: [categoryId],
        tags: ["attention", "Attention", "process"],
        status: "PUBLISHED",
      }),
    );

    expect(post.content).not.toContain("<script");
    expect(post.content).toContain("<strong>world</strong>");
    expect(post.categories).toHaveLength(1);
    expect(post.tags).toHaveLength(2);
  });
});

describe("public search, filters, and pagination", () => {
  it("filters by full text, category, and tag", async () => {
    await createPost(
      authorId,
      postInput({
        title: "A Needle in the Haystack",
        slug: "needle-in-the-haystack",
        content: "<p>This story contains a distinctive marmalade reference.</p>",
        categoryIds: [categoryId],
        tags: ["attention"],
        status: "PUBLISHED",
      }),
    );
    await createPost(
      authorId,
      postInput({
        title: "Another Story",
        slug: "another-story",
        content: "<p>A different story about typography and patience.</p>",
        categoryIds: [secondaryCategoryId],
        status: "PUBLISHED",
      }),
    );

    const bySearch = await listPublishedPosts({ q: "marmalade" });
    expect(bySearch.total).toBe(1);
    expect(bySearch.posts[0]?.slug).toBe("needle-in-the-haystack");

    const byCategory = await listPublishedPosts({ category: "design" });
    expect(byCategory.total).toBe(1);
    expect(byCategory.posts[0]?.slug).toBe("needle-in-the-haystack");

    const byTag = await listPublishedPosts({ tag: "attention" });
    expect(byTag.total).toBe(1);
  });

  it("paginates and clamps out-of-range pages", async () => {
    for (let index = 0; index < 5; index += 1) {
      await createPost(
        authorId,
        postInput({
          title: `Story ${index}`,
          slug: `story-${index}`,
          status: "PUBLISHED",
        }),
      );
    }

    const first = await listPublishedPosts({ perPage: 2, page: 1 });
    expect(first.total).toBe(5);
    expect(first.totalPages).toBe(3);
    expect(first.posts).toHaveLength(2);

    const clamped = await listPublishedPosts({ perPage: 2, page: 99 });
    expect(clamped.page).toBe(3);
    expect(clamped.posts).toHaveLength(1);
  });
});

describe("post updates and deletion", () => {
  it("rejects slug conflicts and replaces taxonomy", async () => {
    const post = await createPost(
      authorId,
      postInput({
        categoryIds: [categoryId],
        tags: ["old-tag"],
      }),
    );
    await createPost(
      authorId,
      postInput({ title: "Taken Slug", slug: "taken-slug" }),
    );

    await expect(
      createPost(authorId, postInput({ title: "Conflict", slug: "taken-slug" })),
    ).rejects.toBeInstanceOf(SlugConflictError);

    const updated = await updatePost(post.id, {
      ...postInput({
        title: "Updated Story",
        categoryIds: [secondaryCategoryId],
        tags: ["new-tag"],
        status: "PUBLISHED",
      }),
      slug: post.slug,
    });

    expect(updated.title).toBe("Updated Story");
    expect(updated.categories.map((entry) => entry.category.slug)).toEqual(["craft"]);
    expect(updated.tags.map((entry) => entry.tag.slug)).toEqual(["new-tag"]);
    expect(updated.publishedAt).not.toBeNull();

    await expect(
      updatePost(post.id, { ...postInput({ slug: "taken-slug" }) }),
    ).rejects.toBeInstanceOf(SlugConflictError);
  });

  it("refuses unknown categories and deletes posts", async () => {
    await expect(
      createPost(authorId, postInput({ categoryIds: ["missing-category"] })),
    ).rejects.toBeInstanceOf(ValidationError);

    const post = await createPost(authorId, postInput());
    await deletePost(post.id);
    expect(await prisma.post.findUnique({ where: { id: post.id } })).toBeNull();
  });
});
