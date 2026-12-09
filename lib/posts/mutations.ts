import { Prisma, type PostStatus } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";
import { sanitizeRichText } from "@/lib/sanitize";
import { slugify } from "@/lib/slug";
import { deleteStoredImage } from "@/lib/storage";
import {
  NotFoundError,
  SlugConflictError,
  TaxonomyConflictError,
  ValidationError,
} from "@/lib/errors";
import type { PostInput } from "@/lib/validation";
import { getAdminPostById } from "@/lib/posts/queries";

const postInclude = {
  author: { select: { id: true, name: true } },
  categories: { include: { category: true } },
  tags: { include: { tag: true } },
} satisfies Prisma.PostInclude;

function mapPostWriteError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      const target = error.meta?.target;
      const fields = Array.isArray(target) ? target.map(String) : [String(target ?? "")];
      if (fields.includes("slug")) throw new SlugConflictError();
      throw new ValidationError("That value is already in use.");
    }
    if (error.code === "P2003") {
      throw new ValidationError("One of the selected categories no longer exists.", {
        categoryIds: "Select valid categories and try again.",
      });
    }
    if (error.code === "P2025") {
      throw new NotFoundError("The requested record no longer exists.");
    }
  }
  throw error;
}

async function resolveTags(tx: Prisma.TransactionClient, tagNames: string[]): Promise<string[]> {
  const ids: string[] = [];
  for (const name of tagNames) {
    const slug = slugify(name);
    if (!slug) continue;

    const existing = await tx.tag.findUnique({ where: { slug }, select: { id: true } });
    if (existing) {
      ids.push(existing.id);
      continue;
    }

    try {
      const created = await tx.tag.create({
        data: { name: name.slice(0, 40), slug },
        select: { id: true },
      });
      ids.push(created.id);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const raced = await tx.tag.findUnique({ where: { slug }, select: { id: true } });
        if (raced) {
          ids.push(raced.id);
          continue;
        }
      }
      throw error;
    }
  }
  return [...new Set(ids)];
}

async function assertCategoriesExist(
  tx: Prisma.TransactionClient,
  categoryIds: string[],
): Promise<string[]> {
  const unique = [...new Set(categoryIds)];
  if (unique.length === 0) return [];
  const found = await tx.category.findMany({
    where: { id: { in: unique } },
    select: { id: true },
  });
  if (found.length !== unique.length) {
    throw new ValidationError("One or more selected categories do not exist.", {
      categoryIds: "Select valid categories and try again.",
    });
  }
  return unique;
}

export async function createPost(authorId: string, input: PostInput) {
  const prisma = await getPrisma();
  const content = sanitizeRichText(input.content);

  try {
    const post = await prisma.$transaction(async (tx) => {
      const categoryIds = await assertCategoriesExist(tx, input.categoryIds);
      const tagIds = await resolveTags(tx, input.tags);

      return tx.post.create({
        data: {
          title: input.title,
          slug: input.slug,
          excerpt: input.excerpt,
          content,
          featuredImage: input.featuredImage,
          featuredImageKey: input.featuredImage ? input.featuredImageKey : null,
          status: input.status,
          publishedAt: input.status === "PUBLISHED" ? new Date() : null,
          authorId,
          categories: {
            create: categoryIds.map((categoryId) => ({ categoryId })),
          },
          tags: {
            create: tagIds.map((tagId) => ({ tagId })),
          },
        },
        include: postInclude,
      });
    });

    return post;
  } catch (error) {
    mapPostWriteError(error);
  }
}

export async function updatePost(id: string, input: PostInput) {
  const prisma = await getPrisma();
  const existing = await prisma.post.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      publishedAt: true,
      featuredImage: true,
      featuredImageKey: true,
    },
  });

  if (!existing) throw new NotFoundError("Post not found.");

  const content = sanitizeRichText(input.content);
  let publishedAt = existing.publishedAt;
  if (input.status === "PUBLISHED" && existing.status !== "PUBLISHED") {
    publishedAt = new Date();
  }
  if (input.status === "PUBLISHED" && !publishedAt) {
    publishedAt = new Date();
  }

  let updated;
  try {
    updated = await prisma.$transaction(async (tx) => {
      const categoryIds = await assertCategoriesExist(tx, input.categoryIds);
      const tagIds = await resolveTags(tx, input.tags);

      return tx.post.update({
        where: { id },
        data: {
          title: input.title,
          slug: input.slug,
          excerpt: input.excerpt,
          content,
          featuredImage: input.featuredImage,
          featuredImageKey: input.featuredImage ? input.featuredImageKey : null,
          status: input.status,
          publishedAt,
          categories: {
            deleteMany: {},
            create: categoryIds.map((categoryId) => ({ categoryId })),
          },
          tags: {
            deleteMany: {},
            create: tagIds.map((tagId) => ({ tagId })),
          },
        },
        include: postInclude,
      });
    });
  } catch (error) {
    mapPostWriteError(error);
  }

  if (existing.featuredImageKey && existing.featuredImageKey !== updated.featuredImageKey) {
    await deleteStoredImage(existing.featuredImageKey);
  }

  return updated;
}

export async function setPostStatus(id: string, status: PostStatus) {
  const prisma = await getPrisma();
  const existing = await prisma.post.findUnique({
    where: { id },
    select: { id: true, status: true, publishedAt: true },
  });
  if (!existing) throw new NotFoundError("Post not found.");

  const publishedAt =
    status === "PUBLISHED" && existing.status !== "PUBLISHED"
      ? new Date()
      : existing.publishedAt;

  try {
    return await prisma.post.update({
      where: { id },
      data: {
        status,
        ...(status === "PUBLISHED" && !publishedAt ? { publishedAt: new Date() } : { publishedAt }),
      },
      include: postInclude,
    });
  } catch (error) {
    mapPostWriteError(error);
  }
}

export async function deletePost(id: string) {
  const prisma = await getPrisma();
  const existing = await prisma.post.findUnique({
    where: { id },
    select: { id: true, featuredImageKey: true },
  });
  if (!existing) throw new NotFoundError("Post not found.");

  try {
    await prisma.post.delete({ where: { id } });
  } catch (error) {
    mapPostWriteError(error);
  }

  if (existing.featuredImageKey) {
    await deleteStoredImage(existing.featuredImageKey);
  }

  return { id };
}

export async function getPostForEditing(id: string) {
  return getAdminPostById(id);
}

function taxonomySlug(name: string, provided?: string): string {
  const slug = provided?.trim() ? provided.trim() : slugify(name);
  if (!slug) {
    throw new ValidationError("Enter a name that can produce a slug, or provide a slug.", {
      slug: "Slug is required.",
    });
  }
  return slug;
}

function mapTaxonomyError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") throw new TaxonomyConflictError();
    if (error.code === "P2025") throw new NotFoundError("The requested record was not found.");
  }
  throw error;
}

export async function createCategory(input: { name: string; slug?: string; description?: string }) {
  const prisma = await getPrisma();
  try {
    return await prisma.category.create({
      data: {
        name: input.name,
        slug: taxonomySlug(input.name, input.slug),
        description: input.description?.trim() ? input.description.trim() : null,
      },
    });
  } catch (error) {
    mapTaxonomyError(error);
  }
}

export async function updateCategory(
  id: string,
  input: { name: string; slug?: string; description?: string },
) {
  const prisma = await getPrisma();
  try {
    return await prisma.category.update({
      where: { id },
      data: {
        name: input.name,
        slug: taxonomySlug(input.name, input.slug),
        description: input.description?.trim() ? input.description.trim() : null,
      },
    });
  } catch (error) {
    mapTaxonomyError(error);
  }
}

export async function deleteCategory(id: string) {
  const prisma = await getPrisma();
  try {
    await prisma.category.delete({ where: { id } });
  } catch (error) {
    mapTaxonomyError(error);
  }
}

export async function createTag(input: { name: string; slug?: string }) {
  const prisma = await getPrisma();
  try {
    return await prisma.tag.create({
      data: {
        name: input.name,
        slug: taxonomySlug(input.name, input.slug),
      },
    });
  } catch (error) {
    mapTaxonomyError(error);
  }
}

export async function updateTag(id: string, input: { name: string; slug?: string }) {
  const prisma = await getPrisma();
  try {
    return await prisma.tag.update({
      where: { id },
      data: {
        name: input.name,
        slug: taxonomySlug(input.name, input.slug),
      },
    });
  } catch (error) {
    mapTaxonomyError(error);
  }
}

export async function deleteTag(id: string) {
  const prisma = await getPrisma();
  try {
    await prisma.tag.delete({ where: { id } });
  } catch (error) {
    mapTaxonomyError(error);
  }
}
