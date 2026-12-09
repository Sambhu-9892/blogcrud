import type { Metadata } from "next";
import Link from "next/link";
import type { PostStatus } from "@prisma/client";
import { Filter, Plus, Search } from "lucide-react";
import {
  listAdminCategories,
  listAdminPosts,
  type AdminSort,
} from "@/lib/posts/queries";
import { formatShortDate, parsePositiveInt } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/admin/status-badge";
import { PostStatusButton } from "@/components/admin/post-status-button";
import { DeletePostButton } from "@/components/admin/delete-post-button";
import { Pagination } from "@/components/public/pagination";
import { EmptyState } from "@/components/public/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PostImage } from "@/components/public/post-image";

export const metadata: Metadata = { title: "Posts" };

type SearchParams = {
  q?: string | string[];
  status?: string | string[];
  category?: string | string[];
  sort?: string | string[];
  page?: string | string[];
};

type PostsPageProps = { searchParams: Promise<SearchParams> };

const STATUS_OPTIONS = new Set(["ALL", "DRAFT", "PUBLISHED", "UNPUBLISHED"]);
const SORT_OPTIONS = new Set(["newest", "oldest", "updated", "title", "published"]);

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function clean(value: string | string[] | undefined, max = 100): string | undefined {
  const raw = first(value)?.trim();
  return raw ? raw.slice(0, max) : undefined;
}

export default async function AdminPostsPage({ searchParams }: PostsPageProps) {
  const params = await searchParams;
  const q = clean(params.q);
  const statusRaw = clean(params.status, 20) ?? "ALL";
  const status = STATUS_OPTIONS.has(statusRaw) ? statusRaw : "ALL";
  const categoryId = clean(params.category, 60);
  const sortRaw = clean(params.sort, 20) ?? "newest";
  const sort = SORT_OPTIONS.has(sortRaw) ? (sortRaw as AdminSort) : "newest";
  const page = parsePositiveInt(first(params.page), 1, 999);

  const [postsData, categories] = await Promise.all([
    listAdminPosts({
      page,
      q,
      status: status as PostStatus | "ALL",
      categoryId,
      sort,
    }),
    listAdminCategories(),
  ]);

  const hasFilters = Boolean(q || status !== "ALL" || categoryId || sort !== "newest");
  const queryParams = {
    q,
    status: status === "ALL" ? undefined : status,
    category: categoryId,
    sort: sort === "newest" ? undefined : sort,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Library</p>
          <h1 className="mt-2 font-editorial text-3xl font-semibold tracking-tight sm:text-4xl">Posts</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {postsData.total} {postsData.total === 1 ? "post" : "posts"} in the archive.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/posts/new">
            <Plus className="h-4 w-4" /> New post
          </Link>
        </Button>
      </div>

      <form action="/admin/posts" className="rounded-xl border bg-card p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
          <div className="relative">
            <label htmlFor="admin-post-search" className="sr-only">Search posts</label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="admin-post-search"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Search posts…"
              className="pl-9"
            />
          </div>
          <div>
            <label htmlFor="filter-status" className="sr-only">Filter by status</label>
            <select
              id="filter-status"
              name="status"
              defaultValue={status}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">All statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Drafts</option>
              <option value="UNPUBLISHED">Unpublished</option>
            </select>
          </div>
          <div>
            <label htmlFor="filter-category" className="sr-only">Filter by category</label>
            <select
              id="filter-category"
              name="category"
              defaultValue={categoryId ?? ""}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name} ({category.postCount})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-sort" className="sr-only">Sort posts</label>
            <select
              id="filter-sort"
              name="sort"
              defaultValue={sort}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="newest">Newest created</option>
              <option value="updated">Recently updated</option>
              <option value="published">Recently published</option>
              <option value="title">Title A–Z</option>
              <option value="oldest">Oldest created</option>
            </select>
          </div>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1"><Filter className="h-4 w-4" /> Apply</Button>
            {hasFilters ? (
              <Button asChild variant="outline">
                <Link href="/admin/posts">Reset</Link>
              </Button>
            ) : null}
          </div>
        </div>
      </form>

      {postsData.posts.length > 0 ? (
        <>
          <div className="hidden rounded-xl border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[44%]">Post</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Categories</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {postsData.posts.map((post) => (
                  <TableRow key={post.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <PostImage
                          src={post.featuredImage}
                          alt=""
                          className="h-12 w-16 shrink-0 rounded-md"
                          sizes="64px"
                        />
                        <div className="min-w-0">
                          <Link href={`/admin/posts/${post.id}/edit`} className="line-clamp-1 font-medium hover:text-primary focus-visible:underline">
                            {post.title}
                          </Link>
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">/blog/{post.slug}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><StatusBadge status={post.status} /></TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {post.categories.slice(0, 2).map((category) => (
                          <Badge key={category.id} variant="muted" className="font-normal">{category.name}</Badge>
                        ))}
                        {post.categories.length > 2 ? (
                          <Badge variant="muted" className="font-normal">+{post.categories.length - 2}</Badge>
                        ) : null}
                        {post.categories.length === 0 ? <span className="text-xs text-muted-foreground">Unsorted</span> : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="whitespace-nowrap text-xs text-muted-foreground">{formatShortDate(post.updatedAt)}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1.5">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/admin/posts/${post.id}/edit`}>Edit</Link>
                        </Button>
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/admin/posts/${post.id}/preview`} target="_blank">Preview</Link>
                        </Button>
                        <PostStatusButton postId={post.id} status={post.status} compact />
                        <DeletePostButton postId={post.id} postTitle={post.title} compact />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="space-y-3 md:hidden">
            {postsData.posts.map((post) => (
              <article key={post.id} className="rounded-xl border bg-card p-4">
                <div className="flex gap-3">
                  <PostImage src={post.featuredImage} alt="" className="h-16 w-20 shrink-0 rounded-md" sizes="80px" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={post.status} />
                      <span className="text-xs text-muted-foreground">{formatShortDate(post.updatedAt)}</span>
                    </div>
                    <Link href={`/admin/posts/${post.id}/edit`} className="mt-1 block font-medium leading-snug hover:text-primary">
                      {post.title}
                    </Link>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">/blog/{post.slug}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
                  <Button asChild variant="outline" size="sm"><Link href={`/admin/posts/${post.id}/edit`}>Edit</Link></Button>
                  <Button asChild variant="ghost" size="sm"><Link href={`/admin/posts/${post.id}/preview`} target="_blank">Preview</Link></Button>
                  <PostStatusButton postId={post.id} status={post.status} compact />
                  <DeletePostButton postId={post.id} postTitle={post.title} compact />
                </div>
              </article>
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          title={hasFilters ? "No posts match those filters" : "No posts yet"}
          description={
            hasFilters
              ? "Try a different search or reset the filters to see the full library."
              : "Start writing your first story. Drafts stay private until you publish them."
          }
          actionLabel={hasFilters ? "Reset filters" : "Write a post"}
          actionHref={hasFilters ? "/admin/posts" : "/admin/posts/new"}
        />
      )}

      {postsData.totalPages > 1 ? (
        <Pagination
          page={postsData.page}
          totalPages={postsData.totalPages}
          basePath="/admin/posts"
          params={queryParams}
          className="pt-2"
        />
      ) : null}
    </div>
  );
}
