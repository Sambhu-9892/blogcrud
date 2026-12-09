import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Eye, Pencil } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guard";
import { getAdminPostById } from "@/lib/posts/queries";
import { sanitizeRichText } from "@/lib/sanitize";
import { formatDate, initials, readingTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/admin/status-badge";
import { PostImage } from "@/components/public/post-image";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Preview post",
  robots: { index: false, follow: false },
};

type PreviewPageProps = { params: Promise<{ id: string }> };

export default async function PreviewPostPage({ params }: PreviewPageProps) {
  await requireAdmin();
  const { id } = await params;
  const post = await getAdminPostById(id);
  if (!post) notFound();

  const content = sanitizeRichText(post.content);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Eye className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold">Editor preview</p>
            <p className="text-xs text-muted-foreground">
              This is exactly how the story will look when published. Drafts remain private to signed-in editors.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/admin/posts/${post.id}/edit`}>
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Link>
          </Button>
          {post.status === "PUBLISHED" ? (
            <Button asChild size="sm">
              <Link href={`/blog/${post.slug}`} target="_blank">
                <ExternalLink className="h-3.5 w-3.5" /> View live
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={post.status} />
        <Link href="/admin/posts" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3 w-3" /> Back to posts
        </Link>
      </div>

      <article className="mx-auto w-full max-w-3xl rounded-xl border bg-card px-5 py-8 shadow-sm sm:px-10 sm:py-12">
        <div className="flex flex-wrap gap-2">
          {post.categories.map((category) => (
            <Badge key={category.id} variant="secondary" className="uppercase tracking-wider">{category.name}</Badge>
          ))}
        </div>
        <h1 className="mt-4 font-editorial text-3xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">{post.title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{post.excerpt}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3 border-y py-4 text-sm">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {initials(post.author.name)}
          </span>
          <span className="font-medium">{post.author.name}</span>
          <span className="text-muted-foreground">
            {post.publishedAt ? formatDate(post.publishedAt) : "Not yet published"} · {readingTime(post.content)} min read
          </span>
        </div>

        {post.featuredImage ? (
          <PostImage src={post.featuredImage} alt={post.title} className="mt-8 aspect-[16/9] rounded-xl" sizes="768px" priority />
        ) : null}

        <div className="prose-editorial mt-8" dangerouslySetInnerHTML={{ __html: content }} />

        {post.tags.length > 0 ? (
          <div className="mt-10 flex flex-wrap gap-2 border-t pt-5">
            {post.tags.map((tag) => <Badge key={tag.id} variant="outline">#{tag.name}</Badge>)}
          </div>
        ) : null}
      </article>
    </div>
  );
}
