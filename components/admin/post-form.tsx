"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { PostStatus } from "@prisma/client";
import { Eye, Loader2, Save, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { slugFromTitle, slugify } from "@/lib/slug";
import { emptyFormState, type FormState } from "@/lib/validation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { FeaturedImageUploader } from "@/components/admin/featured-image-uploader";

type CategoryOption = { id: string; name: string };

export type PostFormData = {
  id: string | null;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string | null;
  featuredImageKey: string | null;
  status: PostStatus;
  categoryIds: string[];
  tags: string[];
};

type PostFormProps = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  post?: PostFormData;
  categories: CategoryOption[];
  tagSuggestions: string[];
};

export function PostForm({ action, post, categories, tagSuggestions }: PostFormProps) {
  const [state, formAction, pending] = useActionState(action, emptyFormState);
  const formRef = useRef<HTMLFormElement>(null);
  const allowNavigationRef = useRef(false);
  const dirtyRef = useRef(false);

  const [dirty, setDirty] = useState(false);
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugManual, setSlugManual] = useState(Boolean(post?.slug));
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [status, setStatus] = useState<PostStatus>(post?.status ?? "DRAFT");
  const [content, setContent] = useState(post?.content ?? "<p></p>");

  function markDirty() {
    dirtyRef.current = true;
    setDirty(true);
  }

  useEffect(() => {
    if (state.message && !state.ok) {
      toast.error(state.message);
      allowNavigationRef.current = false;
    }
  }, [state]);

  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (!dirtyRef.current || allowNavigationRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    }

    function handleAnchorClick(event: MouseEvent) {
      if (!dirtyRef.current || allowNavigationRef.current) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!anchor) return;
      if (anchor.target === "_blank") return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("javascript:")) return;
      if (!window.confirm("You have unsaved changes. Leave this page and discard them?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleAnchorClick, true);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleAnchorClick, true);
    };
  }, []);

  function handleTitleChange(value: string) {
    setTitle(value);
    if (!slugManual) setSlug(slugFromTitle(value));
  }

  function generateSlug() {
    setSlug(slugFromTitle(title));
    setSlugManual(true);
    markDirty();
  }

  function handleSubmit() {
    allowNavigationRef.current = true;
    dirtyRef.current = true;
    setDirty(true);
  }

  const errors = state.fieldErrors ?? {};
  const isEdit = Boolean(post?.id);

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      onInput={markDirty}
      className="space-y-6"
      noValidate
    >
      {state.message && !state.ok ? (
        <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {state.message}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
          <span className={cn("h-2 w-2 rounded-full", dirty ? "bg-amber-500" : "bg-emerald-500")} aria-hidden="true" />
          {dirty ? "Unsaved changes" : "All changes saved"}
        </div>
        <div className="flex flex-wrap gap-2">
          {isEdit ? (
            <Button asChild variant="outline" type="button">
              <Link href={`/admin/posts/${post?.id}/preview`} target="_blank">
                <Eye className="h-4 w-4" /> Preview
              </Link>
            </Button>
          ) : null}
          <Button type="submit" disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {pending ? "Saving…" : isEdit ? "Save changes" : "Create post"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-editorial text-xl">Story details</CardTitle>
              <CardDescription>The headline and summary readers see first.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="title">Title <span className="text-destructive" aria-hidden="true">*</span></Label>
                <Input
                  id="title"
                  name="title"
                  value={title}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  placeholder="A headline worth lingering over"
                  maxLength={160}
                  required
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? "title-error" : undefined}
                  className="text-base"
                />
                {errors.title ? <p id="title-error" className="text-xs text-destructive">{errors.title}</p> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="slug">Slug <span className="text-destructive" aria-hidden="true">*</span></Label>
                <div className="flex gap-2">
                  <div className="flex min-w-0 flex-1">
                    <span className="inline-flex items-center rounded-l-md border border-r-0 border-input bg-muted px-3 text-xs text-muted-foreground">/blog/</span>
                    <Input
                      id="slug"
                      name="slug"
                      value={slug}
                      onChange={(event) => {
                        setSlug(slugify(event.target.value));
                        setSlugManual(true);
                      }}
                      placeholder="my-first-post"
                      maxLength={96}
                      required
                      aria-invalid={Boolean(errors.slug)}
                      aria-describedby={errors.slug ? "slug-error" : "slug-help"}
                      className="rounded-l-none"
                    />
                  </div>
                  <Button type="button" variant="outline" size="icon" onClick={generateSlug} title="Generate slug from title" aria-label="Generate slug from title">
                    <Wand2 className="h-4 w-4" />
                  </Button>
                </div>
                {errors.slug ? (
                  <p id="slug-error" className="text-xs text-destructive">{errors.slug}</p>
                ) : (
                  <p id="slug-help" className="text-xs text-muted-foreground">Lowercase letters, numbers, and hyphens. Must be unique.</p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="excerpt">Excerpt <span className="text-destructive" aria-hidden="true">*</span></Label>
                  <span className="text-xs text-muted-foreground">{excerpt.length}/320</span>
                </div>
                <Textarea
                  id="excerpt"
                  name="excerpt"
                  value={excerpt}
                  onChange={(event) => setExcerpt(event.target.value)}
                  placeholder="A concise summary that invites the reader in."
                  rows={4}
                  maxLength={320}
                  required
                  aria-invalid={Boolean(errors.excerpt)}
                  aria-describedby={errors.excerpt ? "excerpt-error" : undefined}
                />
                {errors.excerpt ? <p id="excerpt-error" className="text-xs text-destructive">{errors.excerpt}</p> : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-editorial text-xl">Content</CardTitle>
              <CardDescription>Rich text with headings, lists, links, code blocks, and images.</CardDescription>
            </CardHeader>
            <CardContent>
              <RichTextEditor initialContent={post?.content ?? "<p></p>"} onChange={setContent} onDirty={markDirty} />
              <input type="hidden" name="content" value={content} readOnly />
              {errors.content ? <p className="mt-2 text-xs text-destructive">{errors.content}</p> : null}
              <p className="mt-2 text-xs text-muted-foreground">
                Content is sanitized on the server before it is stored or rendered.
              </p>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-6">
          <Card>
            <CardHeader>
              <CardTitle className="font-editorial text-lg">Publishing</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <select
                  id="status"
                  name="status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value as PostStatus)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="DRAFT">Draft — private</option>
                  <option value="PUBLISHED">Published — public</option>
                  <option value="UNPUBLISHED">Unpublished — hidden</option>
                </select>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {status === "PUBLISHED"
                    ? "This story will be visible on the public site as soon as you save."
                    : status === "DRAFT"
                      ? "Drafts are private and never appear in search or the sitemap."
                      : "Unpublished stories remain hidden but keep their publication history."}
                </p>
                {errors.status ? <p className="text-xs text-destructive">{errors.status}</p> : null}
              </div>

              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {pending ? "Saving…" : isEdit ? "Save changes" : "Create post"}
              </Button>

              {isEdit && status === "PUBLISHED" && slug ? (
                <Button asChild variant="outline" className="w-full" type="button">
                  <Link href={`/blog/${slug}`} target="_blank">View public post</Link>
                </Button>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-editorial text-lg">Featured image</CardTitle>
            </CardHeader>
            <CardContent>
              <FeaturedImageUploader
                initialUrl={post?.featuredImage ?? null}
                initialKey={post?.featuredImageKey ?? null}
                onDirty={markDirty}
              />
              {errors.featuredImage ? <p className="mt-2 text-xs text-destructive">{errors.featuredImage}</p> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-editorial text-lg">Categories</CardTitle>
            </CardHeader>
            <CardContent>
              {categories.length > 0 ? (
                <div className="max-h-52 space-y-1 overflow-y-auto pr-1">
                  {categories.map((category) => (
                    <label key={category.id} className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-accent/50">
                      <input
                        type="checkbox"
                        name="categoryIds"
                        value={category.id}
                        defaultChecked={post?.categoryIds.includes(category.id)}
                        className="h-4 w-4 rounded border-input accent-[var(--primary)]"
                      />
                      {category.name}
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No categories yet. <Link href="/admin/taxonomy" className="text-primary hover:underline">Create one</Link>.
                </p>
              )}
              {errors.categoryIds ? <p className="mt-2 text-xs text-destructive">{errors.categoryIds}</p> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-editorial text-lg">Tags</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Label htmlFor="tags" className="sr-only">Tags</Label>
              <Input
                id="tags"
                name="tags"
                defaultValue={post?.tags.join(", ") ?? ""}
                placeholder="craft, writing, design"
                list="tag-suggestions"
                aria-describedby="tags-help"
              />
              <datalist id="tag-suggestions">
                {tagSuggestions.map((tag) => <option key={tag} value={tag} />)}
              </datalist>
              <p id="tags-help" className="text-xs leading-relaxed text-muted-foreground">
                Separate tags with commas. New tags are created automatically.
              </p>
              {errors.tags ? <p className="text-xs text-destructive">{errors.tags}</p> : null}
              {post?.tags.length ? (
                <div className="flex flex-wrap gap-1 pt-1">
                  {post.tags.map((tag) => <Badge key={tag} variant="muted" className="font-normal">#{tag}</Badge>)}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>
    </form>
  );
}
