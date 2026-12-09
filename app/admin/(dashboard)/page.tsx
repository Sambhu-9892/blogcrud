import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, FileText, Globe2, PenLine, Plus, Tags } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/guard";
import { getDashboardStats, listAdminPosts } from "@/lib/posts/queries";
import { formatShortDate, readingTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/admin/status-badge";
import { PostStatusButton } from "@/components/admin/post-status-button";
import { EmptyState } from "@/components/public/empty-state";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  const [user, stats, recent] = await Promise.all([
    getCurrentUser(),
    getDashboardStats(),
    listAdminPosts({ perPage: 5, sort: "updated" }),
  ]);

  const statCards = [
    {
      label: "Total posts",
      value: stats.total,
      hint: "All drafts and published work",
      icon: FileText,
      href: "/admin/posts",
    },
    {
      label: "Published",
      value: stats.published,
      hint: "Visible on the public site",
      icon: Globe2,
      href: "/admin/posts?status=PUBLISHED",
    },
    {
      label: "Drafts",
      value: stats.drafts,
      hint: "Private works in progress",
      icon: PenLine,
      href: "/admin/posts?status=DRAFT",
    },
    {
      label: "Categories",
      value: stats.categories,
      hint: `${stats.tags} tags · ${stats.unpublished} unpublished`,
      icon: Tags,
      href: "/admin/taxonomy",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Editorial overview</p>
          <h1 className="mt-2 font-editorial text-3xl font-semibold tracking-tight sm:text-4xl">
            Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, {user?.name.split(" ")[0] ?? "editor"}.
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Here is what is happening across the journal.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/" target="_blank">
              <BookOpen className="h-4 w-4" /> View site
            </Link>
          </Button>
          <Button asChild>
            <Link href="/admin/posts/new">
              <Plus className="h-4 w-4" /> New post
            </Link>
          </Button>
        </div>
      </div>

      <section aria-label="Blog statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.label} href={stat.href} className="group focus-visible:rounded-xl">
              <Card className="h-full transition-colors group-hover:border-primary/30 group-hover:bg-card">
                <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </CardHeader>
                <CardContent>
                  <p className="font-editorial text-3xl font-semibold">{stat.value}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{stat.hint}</p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </section>

      <section aria-labelledby="recent-posts-heading">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0 border-b">
            <div>
              <CardTitle id="recent-posts-heading" className="font-editorial text-xl">Recent updates</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">The latest work touched at the editorial desk.</p>
            </div>
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/admin/posts">
                All posts <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {recent.posts.length > 0 ? (
              <ul className="divide-y">
                {recent.posts.map((post) => (
                  <li key={post.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={post.status} />
                        <span className="text-xs text-muted-foreground">
                          Updated {formatShortDate(post.updatedAt)} · {readingTime(post.content)} min read
                        </span>
                      </div>
                      <Link href={`/admin/posts/${post.id}/edit`} className="mt-1.5 block truncate font-medium hover:text-primary focus-visible:underline">
                        {post.title}
                      </Link>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <PostStatusButton postId={post.id} status={post.status} compact />
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/admin/posts/${post.id}/edit`}>Edit</Link>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-6">
                <EmptyState
                  title="Start the journal"
                  description="Create your first post, add a category, and publish when you are ready."
                  actionLabel="Write the first post"
                  actionHref="/admin/posts/new"
                />
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {stats.total === 0 ? (
        <section className="rounded-xl border border-dashed bg-card/60 p-6">
          <h2 className="font-editorial text-lg font-semibold">A short setup path</h2>
          <ol className="mt-3 grid gap-3 text-sm text-muted-foreground sm:grid-cols-3">
            <li className="rounded-lg border bg-background p-4"><span className="font-medium text-foreground">1. Add a topic.</span> Create categories in Taxonomy to organize the journal.</li>
            <li className="rounded-lg border bg-background p-4"><span className="font-medium text-foreground">2. Write a draft.</span> Use the rich editor and save privately while you refine it.</li>
            <li className="rounded-lg border bg-background p-4"><span className="font-medium text-foreground">3. Publish.</span> Publish from the editor or dashboard when it is ready.</li>
          </ol>
        </section>
      ) : null}
    </div>
  );
}
