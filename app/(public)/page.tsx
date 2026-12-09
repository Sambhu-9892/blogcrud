import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { getCachedCategoriesWithCounts, getCachedPublishedPosts } from "@/lib/posts/cached";
import { parsePositiveInt } from "@/lib/utils";
import { PostCard } from "@/components/public/post-card";
import { Pagination } from "@/components/public/pagination";
import { EmptyState } from "@/components/public/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Folio — A journal of ideas and craft",
  description:
    "Read essays and field notes on craft, technology, design, and the practice of paying attention.",
  alternates: { canonical: "/" },
};

type HomePageProps = {
  searchParams: Promise<{ page?: string | string[] }>;
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const page = parsePositiveInt(first(params.page), 1, 999);

  const [postsData, categories] = await Promise.all([
    getCachedPublishedPosts({ page }),
    getCachedCategoriesWithCounts(),
  ]);

  const visibleCategories = categories.filter((category) => category.postCount > 0);
  const featured = postsData.page === 1 ? postsData.posts[0] : null;
  const gridPosts = featured ? postsData.posts.slice(1) : postsData.posts;
  const totalPosts = postsData.total;

  return (
    <div>
      <section className="paper-grain border-b border-border/60">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
            <div className="animate-rise">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Independent since 2026
              </div>
              <h1 className="font-editorial text-4xl font-semibold leading-[1.05] tracking-[-0.02em] text-balance sm:text-6xl">
                Ideas worth
                <span className="text-primary"> lingering </span>
                over.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Essays, field notes, and quiet observations about craft, technology, and the
                practice of paying attention to what we make.
              </p>
            </div>
            <div className="flex flex-wrap gap-6 border-t border-border/70 pt-5 text-sm lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div>
                <p className="font-editorial text-3xl font-semibold">{totalPosts}</p>
                <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">Published stories</p>
              </div>
              <div>
                <p className="font-editorial text-3xl font-semibold">{visibleCategories.length}</p>
                <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">Topics explored</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        {featured ? (
          <section aria-labelledby="featured-heading" className="mb-14">
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 id="featured-heading" className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Featured story
              </h2>
              <span className="hidden h-px flex-1 bg-border sm:block" aria-hidden="true" />
            </div>
            <PostCard post={featured} featured priority />
          </section>
        ) : null}

        <section aria-labelledby="latest-heading">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="latest-heading" className="font-editorial text-3xl font-semibold tracking-tight sm:text-4xl">
                {featured ? "More from the journal" : "Latest from the journal"}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Thoughtful reads for unhurried moments.
              </p>
            </div>
            <Button asChild variant="ghost" className="group">
              <Link href="/blog">
                Browse all stories
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
          </div>

          {gridPosts.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {gridPosts.map((post) => (
                <PostCard key={post.id} post={post} priority={false} />
              ))}
            </div>
          ) : !featured ? (
            <EmptyState
              title="The first story is on its way"
              description="Published posts will appear here. Sign in to the editor dashboard to write and publish the opening piece."
              actionLabel="Open the dashboard"
              actionHref="/admin"
            />
          ) : null}

          <Pagination
            page={postsData.page}
            totalPages={postsData.totalPages}
            basePath="/"
            className="mt-12"
          />
        </section>

        {visibleCategories.length > 0 ? (
          <section aria-labelledby="topics-heading" className="mt-20 border-t border-border pt-12">
            <div className="mb-7 flex items-end justify-between gap-4">
              <div>
                <h2 id="topics-heading" className="font-editorial text-3xl font-semibold tracking-tight">
                  Browse by topic
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">Follow a thread that interests you.</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleCategories.slice(0, 6).map((category) => (
                <Link
                  key={category.id}
                  href={`/blog?category=${category.slug}`}
                  className="group flex items-start justify-between gap-4 rounded-xl border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>
                    <span className="font-editorial text-lg font-semibold">{category.name}</span>
                    {category.description ? (
                      <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">{category.description}</span>
                    ) : null}
                  </span>
                  <Badge variant="muted" className="shrink-0">{category.postCount}</Badge>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
