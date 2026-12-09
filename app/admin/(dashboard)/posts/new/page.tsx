import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createPostAction } from "@/app/actions/posts";
import { getTaxonomyOptions } from "@/lib/posts/queries";
import { PostForm } from "@/components/admin/post-form";

export const metadata: Metadata = { title: "New post" };

export default async function NewPostPage() {
  const { categories, tags } = await getTaxonomyOptions();

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/posts" className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
          <ChevronLeft className="h-3.5 w-3.5" /> Back to posts
        </Link>
        <h1 className="mt-3 font-editorial text-3xl font-semibold tracking-tight sm:text-4xl">New story</h1>
        <p className="mt-2 text-sm text-muted-foreground">Write a draft, add the details, and publish when it is ready.</p>
      </div>

      <PostForm
        action={createPostAction}
        categories={categories.map(({ id, name }) => ({ id, name }))}
        tagSuggestions={tags.map((tag) => tag.name)}
      />
    </div>
  );
}
