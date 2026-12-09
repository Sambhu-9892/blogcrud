import type { Prisma, PostStatus } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";

export const PUBLIC_POSTS_PER_PAGE = 9;
export const ADMIN_POSTS_PER_PAGE = 10;

const postInclude = {
  author: { select: { id: true, name: true } },
  categories: {
    include: { category: true },
    orderBy: { category: { name: "asc" } },
  },
  tags: {
    include: { tag: true },
    orderBy: { tag: { name: "asc" } },
  },
} satisfies Prisma.PostInclude;

const publicStatusWhere = (): Prisma.PostWhereInput => ({
  status: "PUBLISHED",
  publishedAt: { lte: new Date() },
});

type PostWithRelations = Prisma.PostGetPayload<{ include: typeof postInclude }>;

export type BlogPost = Omit<PostWithRelations, "categories" | "tags"> & {
  categories: PostWithRelations["categories"][number]["category"][];
  tags: PostWithRelations["tags"][number]["tag"][];
};

function serializePost(post: PostWithRelations): BlogPost {
  const { categories, tags, ...rest } = post;
  return {
    ...rest,
    categories: categories.map((entry) => entry.category),
    tags: tags.map((entry) => entry.tag),
  };
}

export type CategoryWithCount = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
  postCount: number;
};

export type TagWithCount = {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  postCount: number;
};

type PublishedListParams = {
  page?: number;
  perPage?: number;
  q?: string;
  category?: string;
  tag?: string;
};

function normalizeQuery(q?: string): string | undefined {
  const trimmed = q?.trim().slice(0, 100);
  return trimmed ? trimmed : undefined;
}

function publishedWhere(params: PublishedListParams): Prisma.PostWhereInput {
  const where: Prisma.PostWhereInput = publicStatusWhere();
  const q = normalizeQuery(params.q);
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { excerpt: { contains: q, mode: "insensitive" } },
      { content: { contains: q, mode: "insensitive" } },
    ];
  }
  if (params.category) {
    where.categories = { some: { category: { slug: params.category } } };
  }
  if (params.tag) {
    where.tags = { some: { tag: { slug: params.tag } } };
  }
  return where;
}

export async function listPublishedPosts(params: PublishedListParams = {}) {
  const prisma = await getPrisma();
  const perPage = Math.min(Math.max(params.perPage ?? PUBLIC_POSTS_PER_PAGE, 1), 50);
  const requestedPage = Math.max(params.page ?? 1, 1);
  const where = publishedWhere(params);

  const total = await prisma.post.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(requestedPage, totalPages);

  const posts = await prisma.post.findMany({
    where,
    include: postInclude,
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    skip: (page - 1) * perPage,
    take: perPage,
  });

  return {
    posts: posts.map(serializePost),
    total,
    totalPages,
    page,
    perPage,
  };
}

export async function getPublishedPostBySlug(slug: string): Promise<BlogPost | null> {
  const prisma = await getPrisma();
  const post = await prisma.post.findFirst({
    where: { slug, ...publicStatusWhere() },
    include: postInclude,
  });
  return post ? serializePost(post) : null;
}

export async function getPublishedPostCount(): Promise<number> {
  const prisma = await getPrisma();
  return prisma.post.count({ where: publicStatusWhere() });
}

export async function getAdjacentPublishedPosts(post: BlogPost) {
  if (!post.publishedAt) return { previous: null, next: null };
  const prisma = await getPrisma();

  const [previous, next] = await Promise.all([
    prisma.post.findFirst({
      where: {
        ...publicStatusWhere(),
        id: { not: post.id },
        publishedAt: { lt: post.publishedAt },
      },
      orderBy: { publishedAt: "desc" },
      select: { title: true, slug: true },
    }),
    prisma.post.findFirst({
      where: {
        ...publicStatusWhere(),
        id: { not: post.id },
        publishedAt: { gt: post.publishedAt },
      },
      orderBy: { publishedAt: "asc" },
      select: { title: true, slug: true },
    }),
  ]);

  return { previous, next };
}

export async function getRelatedPosts(post: BlogPost, limit = 3): Promise<BlogPost[]> {
  const prisma = await getPrisma();
  const categoryIds = post.categories.map((category) => category.id);
  const tagIds = post.tags.map((tag) => tag.id);

  if (categoryIds.length === 0 && tagIds.length === 0) {
    const latest = await prisma.post.findMany({
      where: { ...publicStatusWhere(), id: { not: post.id } },
      include: postInclude,
      orderBy: [{ publishedAt: "desc" }],
      take: limit,
    });
    return latest.map(serializePost);
  }

  const related = await prisma.post.findMany({
    where: {
      ...publicStatusWhere(),
      id: { not: post.id },
      OR: [
        ...(categoryIds.length > 0
          ? [{ categories: { some: { categoryId: { in: categoryIds } } } }]
          : []),
        ...(tagIds.length > 0 ? [{ tags: { some: { tagId: { in: tagIds } } } }] : []),
      ],
    },
    include: postInclude,
    orderBy: [{ publishedAt: "desc" }],
    take: limit,
  });
  return related.map(serializePost);
}

export async function listCategoriesWithCounts(): Promise<CategoryWithCount[]> {
  const prisma = await getPrisma();
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: {
          posts: {
            where: {
              post: { status: "PUBLISHED", publishedAt: { lte: new Date() } },
            },
          },
        },
      },
    },
  });

  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
    postCount: category._count.posts,
  }));
}

export async function listTagsWithCounts(): Promise<TagWithCount[]> {
  const prisma = await getPrisma();
  const tags = await prisma.tag.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: {
          posts: {
            where: {
              post: { status: "PUBLISHED", publishedAt: { lte: new Date() } },
            },
          },
        },
      },
    },
  });

  return tags.map((tag) => ({
    id: tag.id,
    name: tag.name,
    slug: tag.slug,
    createdAt: tag.createdAt,
    postCount: tag._count.posts,
  }));
}

export async function getPublishedCategoryBySlug(slug: string) {
  const prisma = await getPrisma();
  return prisma.category.findUnique({ where: { slug } });
}

export async function getPublishedTagBySlug(slug: string) {
  const prisma = await getPrisma();
  return prisma.tag.findUnique({ where: { slug } });
}

export type AdminSort = "newest" | "oldest" | "updated" | "title" | "published";

type AdminListParams = {
  page?: number;
  perPage?: number;
  q?: string;
  status?: PostStatus | "ALL";
  categoryId?: string;
  sort?: AdminSort;
};

const adminOrderBy: Record<AdminSort, Prisma.PostOrderByWithRelationInput[]> = {
  newest: [{ createdAt: "desc" }],
  oldest: [{ createdAt: "asc" }],
  updated: [{ updatedAt: "desc" }],
  title: [{ title: "asc" }],
  published: [{ publishedAt: "desc" }],
};

export async function listAdminPosts(params: AdminListParams = {}) {
  const prisma = await getPrisma();
  const perPage = Math.min(Math.max(params.perPage ?? ADMIN_POSTS_PER_PAGE, 1), 100);
  const requestedPage = Math.max(params.page ?? 1, 1);
  const where: Prisma.PostWhereInput = {};

  const q = normalizeQuery(params.q);
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { excerpt: { contains: q, mode: "insensitive" } },
      { content: { contains: q, mode: "insensitive" } },
    ];
  }
  if (params.status && params.status !== "ALL") {
    where.status = params.status;
  }
  if (params.categoryId) {
    where.categories = { some: { categoryId: params.categoryId } };
  }

  const total = await prisma.post.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(requestedPage, totalPages);

  const posts = await prisma.post.findMany({
    where,
    include: postInclude,
    orderBy: adminOrderBy[params.sort ?? "newest"],
    skip: (page - 1) * perPage,
    take: perPage,
  });

  return {
    posts: posts.map(serializePost),
    total,
    totalPages,
    page,
    perPage,
  };
}

export async function getAdminPostById(id: string): Promise<BlogPost | null> {
  const prisma = await getPrisma();
  const post = await prisma.post.findUnique({ where: { id }, include: postInclude });
  return post ? serializePost(post) : null;
}

export type DashboardStats = {
  total: number;
  published: number;
  drafts: number;
  unpublished: number;
  categories: number;
  tags: number;
  users: number;
};

export async function getDashboardStats(): Promise<DashboardStats> {
  const prisma = await getPrisma();
  const [grouped, categories, tags, users] = await Promise.all([
    prisma.post.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.category.count(),
    prisma.tag.count(),
    prisma.user.count(),
  ]);

  const counts = new Map(grouped.map((group) => [group.status, group._count._all]));
  const published = counts.get("PUBLISHED") ?? 0;
  const drafts = counts.get("DRAFT") ?? 0;
  const unpublished = counts.get("UNPUBLISHED") ?? 0;

  return {
    total: published + drafts + unpublished,
    published,
    drafts,
    unpublished,
    categories,
    tags,
    users,
  };
}

export async function getTaxonomyOptions() {
  const prisma = await getPrisma();
  const [categories, tags] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.tag.findMany({ orderBy: { name: "asc" } }),
  ]);
  return { categories, tags };
}

export async function listAdminCategories() {
  const prisma = await getPrisma();
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { posts: true } } },
  });
  return categories.map((category) => ({
    ...category,
    postCount: category._count.posts,
  }));
}

export async function listAdminTags() {
  const prisma = await getPrisma();
  const tags = await prisma.tag.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { posts: true } } },
  });
  return tags.map((tag) => ({
    ...tag,
    postCount: tag._count.posts,
  }));
}

export async function listAllPublishedForSitemap() {
  const prisma = await getPrisma();
  return prisma.post.findMany({
    where: publicStatusWhere(),
    select: {
      slug: true,
      updatedAt: true,
      categories: { select: { category: { select: { slug: true } } } },
      tags: { select: { tag: { select: { slug: true } } } },
    },
    orderBy: { publishedAt: "desc" },
  });
}
