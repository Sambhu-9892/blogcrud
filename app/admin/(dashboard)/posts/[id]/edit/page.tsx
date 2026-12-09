import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { updatePostAction } from "@/app/actions/posts";
import { getAdminPostById, getTaxonomyOptions } from "@/lib/posts/queries";
import { formatShortDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/admin/status-badge";
import { PostForm } from "@/components/admin/post-form";
import { DeletePostButton } from "@/components/admin/delete-post-button";
import { QueryToast } from "@/components/admin/query-toast";

export const metadata: Metadata = { title: "Edit post" };

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditPostPage({ params }: EditPageProps) {
  const { id } = await params;
  const [post, taxonomy] = await Promise.all([getAdminPostById(id), getTaxonomyOptions()]);
  if (!post) notFound();

  const action = updatePostAction.bind(null, post.id);

  return (
    <div className="space-y-6">
      <QueryToast param="created" message="Post created." description="Continue editing or publish when you are ready." />
      <QueryToast param="saved" message="Changes saved." />

      <div>
        <Link href="/admin/posts" className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
          <ChevronLeft className="h-3.5 w-3.5" /> Back to posts
        </Link>
        <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={post.status} />
              <span className="text-xs text-muted-foreground">Updated {formatShortDate(post.updatedAt)}</span>
            </div>
            <h1 className="mt-2 line-clamp-2 font-editorial text-2xl font-semibold tracking-tight sm:text-3xl">{post.title}</h1>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {post.status === "PUBLISHED" ? (
              <Button asChild variant="outline" size="sm">
                <Link href={`/blog/${post.slug}`} target="_blank">
                  <ExternalLink className="h-3.5 w-3.5" /> View public
                </Link>
              </Button>
            ) : null}
            <DeletePostButton postId={post.id} postTitle={post.title} redirectTo="/admin/posts" />
          </div>
        </div>
      </div>

      <PostForm
        action={action}
        post={{
          id: post.id,
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          content: post.content,
          featuredImage: post.featuredImage,
          featuredImageKey: post.featuredImageKey,
          status: post.status,
          categoryIds: post.categories.map((category) => category.id),
          tags: post.tags.map((tag) => tag.name),
        }}
        categories={taxonomy.categories.map(({ id: categoryId, name }) => ({ id: categoryId, name }))}
        tagSuggestions={taxonomy.tags.map((tag) => tag.name)}
      />
    </div>
  );
}
