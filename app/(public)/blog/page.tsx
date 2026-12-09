import type { Metadata } from "next";
import Link from "next/link";
import { Search, X } from "lucide-react";
import {
  getCachedCategoriesWithCounts,
  getCachedPublishedPosts,
  getCachedTagsWithCounts,
} from "@/lib/posts/cached";
import { buildQueryString, parsePositiveInt } from "@/lib/utils";
import { PostCard } from "@/components/public/post-card";
import { Pagination } from "@/components/public/pagination";
import { EmptyState } from "@/components/public/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type SearchParams = {
  q?: string | string[];
  category?: string | string[];
  tag?: string | string[];
  page?: string | string[];
};

type BlogPageProps = {
  searchParams: Promise<SearchParams>;
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function clean(value: string | string[] | undefined, max = 100): string | undefined {
  const raw = first(value)?.trim();
  if (!raw) return undefined;
  return raw.slice(0, max);
}

export async function generateMetadata({ searchParams }: BlogPageProps): Promise<Metadata> {
  const params = await searchParams;
  const q = clean(params.q);
  return {
    title: q ? `Search: ${q}` : "All stories",
    description:
      "Browse every story in the Folio journal. Search essays by title, topic, and tag.",
    alternates: { canonical: "/blog" },
    robots: q ? { index: false, follow: true } : undefined,
  };
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const params = await searchParams;
  const q = clean(params.q);
  const category = clean(params.category, 96);
  const tag = clean(params.tag, 96);
  const page = parsePositiveInt(first(params.page), 1, 999);

  const [postsData, categories, tags] = await Promise.all([
    getCachedPublishedPosts({ q, category, tag, page }),
    getCachedCategoriesWithCounts(),
    getCachedTagsWithCounts(),
  ]);

  const activeCategory = category
    ? categories.find((entry) => entry.slug === category)
    : undefined;
  const activeTag = tag ? tags.find((entry) => entry.slug === tag) : undefined;
  const hasFilters = Boolean(q || category || tag);

  const clearHref = "/blog";
  const queryParams = { q, category, tag };

  let heading = "All stories";
  if (q) heading = `Search results for “${q}”`;
  else if (activeCategory) heading = activeCategory.name;
  else if (activeTag) heading = `#${activeTag.name}`;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <nav aria-label="Breadcrumb" className="mb-6 text-xs text-muted-foreground">
        <ol className="flex items-center gap-2">
          <li><Link href="/" className="hover:text-foreground focus-visible:underline">Home</Link></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-foreground">Stories</li>
        </ol>
      </nav>

      <header className="max-w-3xl">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary">The journal</p>
        <h1 className="font-editorial text-4xl font-semibold tracking-tight sm:text-5xl">{heading}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {postsData.total === 0
            ? "No stories match this view yet."
            : `${postsData.total} ${postsData.total === 1 ? "story" : "stories"} found.`}
          {activeCategory?.description ? ` ${activeCategory.description}` : ""}
        </p>
      </header>

      <form action="/blog" className="mt-8 rounded-xl border bg-card p-4 shadow-sm" role="search">
        <div className="grid gap-3 md:grid-cols-[1.6fr_1fr_1fr_auto]">
          <div className="relative">
            <label htmlFor="search-q" className="sr-only">Search by title, excerpt, or content</label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              id="search-q"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Search title, excerpt, or content…"
              className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <div>
            <label htmlFor="search-category" className="sr-only">Filter by category</label>
            <select
              id="search-category"
              name="category"
              defaultValue={category ?? ""}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">All categories</option>
              {categories.map((entry) => (
                <option key={entry.id} value={entry.slug}>{entry.name} ({entry.postCount})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="search-tag" className="sr-only">Filter by tag</label>
            <select
              id="search-tag"
              name="tag"
              defaultValue={tag ?? ""}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">All tags</option>
              {tags.map((entry) => (
                <option key={entry.id} value={entry.slug}>{entry.name} ({entry.postCount})</option>
              ))}
            </select>
          </div>
          <Button type="submit" className="md:h-10">Search</Button>
        </div>
      </form>

      {hasFilters ? (
        <div className="mt-4 flex flex-wrap items-center gap-2" aria-live="polite">
          <span className="text-xs font-medium text-muted-foreground">Active filters:</span>
          {q ? (
            <Badge variant="secondary" className="gap-1.5 py-1">
              Search: {q}
              <Link href={`/blog${buildQueryString({ category, tag })}`} aria-label="Clear search" className="rounded-full hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
                <X className="h-3 w-3" />
              </Link>
            </Badge>
          ) : null}
          {activeCategory ? (
            <Badge variant="secondary" className="gap-1.5 py-1">
              {activeCategory.name}
              <Link href={`/blog${buildQueryString({ q, tag })}`} aria-label={`Clear category ${activeCategory.name}`} className="rounded-full hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
                <X className="h-3 w-3" />
              </Link>
            </Badge>
          ) : null}
          {activeTag ? (
            <Badge variant="secondary" className="gap-1.5 py-1">
              #{activeTag.name}
              <Link href={`/blog${buildQueryString({ q, category })}`} aria-label={`Clear tag ${activeTag.name}`} className="rounded-full hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
                <X className="h-3 w-3" />
              </Link>
            </Badge>
          ) : null}
          <Link href={clearHref} className="text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:underline">
            Clear all
          </Link>
        </div>
      ) : null}

      <div className="mt-10">
        {postsData.posts.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {postsData.posts.map((post, index) => (
              <PostCard key={post.id} post={post} priority={index < 3} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={hasFilters ? "No stories match those filters" : "Nothing published yet"}
            description={
              hasFilters
                ? "Try a broader search, remove a filter, or browse all stories."
                : "When the first story is published it will appear here. Check back soon."
            }
            actionLabel={hasFilters ? "Clear filters" : "Back home"}
            actionHref={hasFilters ? clearHref : "/"}
          />
        )}
      </div>

      <Pagination
        page={postsData.page}
        totalPages={postsData.totalPages}
        basePath="/blog"
        params={queryParams}
        className="mt-12"
      />
    </div>
  );
}
