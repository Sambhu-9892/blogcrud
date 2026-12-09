import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getAdjacentPublishedPosts, getRelatedPosts } from "@/lib/posts/queries";
import { getCachedPublishedPostBySlug } from "@/lib/posts/cached";
import { absoluteUrl, formatDate, initials, readingTime, safeJsonLd } from "@/lib/utils";
import { sanitizeRichText } from "@/lib/sanitize";
import { Badge } from "@/components/ui/badge";
import { PostImage } from "@/components/public/post-image";
import { PostCard } from "@/components/public/post-card";
import { SocialShare } from "@/components/public/social-share";

type PostPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getCachedPublishedPostBySlug(slug);
  if (!post) notFound();

  const canonical = `/blog/${post.slug}`;
  const image = post.featuredImage ? absoluteUrl(post.featuredImage) : absoluteUrl("/og-default.png");
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical },
    openGraph: {
      type: "article",
      url: canonical,
      title: post.title,
      description: post.excerpt,
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      authors: [post.author.name],
      tags: post.tags.map((tag) => tag.name),
      section: post.categories[0]?.name,
      images: [{ url: image, width: 1200, height: 630, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: [image],
    },
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params;
  const post = await getCachedPublishedPostBySlug(slug);
  if (!post) notFound();

  const [adjacent, related] = await Promise.all([
    getAdjacentPublishedPosts(post),
    getRelatedPosts(post, 3),
  ]);

  const content = sanitizeRichText(post.content);
  const articleUrl = absoluteUrl(`/blog/${post.slug}`);
  const publishedIso = post.publishedAt?.toISOString();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: publishedIso,
    dateModified: post.updatedAt.toISOString(),
    mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl },
    image: post.featuredImage ? [absoluteUrl(post.featuredImage)] : [absoluteUrl("/og-default.png")],
    author: { "@type": "Person", name: post.author.name },
    publisher: {
      "@type": "Organization",
      name: "Folio",
      logo: { "@type": "ImageObject", url: absoluteUrl("/og-default.png") },
    },
    articleSection: post.categories.map((category) => category.name),
    keywords: post.tags.map((tag) => tag.name).join(", "),
    wordCount: content.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length,
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <article>
        <header className="mx-auto w-full max-w-4xl px-4 pt-10 sm:px-6 sm:pt-14">
          <nav aria-label="Breadcrumb" className="mb-7 text-xs text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-2">
              <li><Link href="/" className="hover:text-foreground focus-visible:underline">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li><Link href="/blog" className="hover:text-foreground focus-visible:underline">Stories</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="line-clamp-1 text-foreground">{post.title}</li>
            </ol>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            {post.categories.map((category) => (
              <Link key={category.id} href={`/blog?category=${category.slug}`} className="focus-visible:rounded-full">
                <Badge variant="secondary" className="uppercase tracking-wider">{category.name}</Badge>
              </Link>
            ))}
          </div>

          <h1 className="mt-5 font-editorial text-4xl font-semibold leading-[1.08] tracking-[-0.02em] text-balance sm:text-5xl">
            {post.title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">{post.excerpt}</p>

          <div className="mt-7 flex flex-col gap-5 border-y border-border py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                {initials(post.author.name)}
              </span>
              <div>
                <p className="text-sm font-semibold">{post.author.name}</p>
                <p className="text-xs text-muted-foreground">
                  {post.publishedAt ? (
                    <time dateTime={publishedIso}>{formatDate(post.publishedAt)}</time>
                  ) : null}
                  <span aria-hidden="true"> · </span>
                  {readingTime(post.content)} min read
                </p>
              </div>
            </div>
            <SocialShare url={articleUrl} title={post.title} />
          </div>
        </header>

        {post.featuredImage ? (
          <div className="mx-auto mt-9 w-full max-w-5xl px-4 sm:px-6">
            <PostImage
              src={post.featuredImage}
              alt={post.title}
              className="aspect-[16/9] rounded-xl"
              sizes="(max-width: 1024px) 100vw, 1024px"
              priority
            />
          </div>
        ) : null}

        <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="prose-editorial" dangerouslySetInnerHTML={{ __html: content }} />

          {post.tags.length > 0 ? (
            <div className="mt-12 flex flex-wrap items-center gap-2 border-t pt-7">
              <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Filed under</span>
              {post.tags.map((tag) => (
                <Link key={tag.id} href={`/blog?tag=${tag.slug}`} className="focus-visible:rounded-full">
                  <Badge variant="outline" className="hover:border-primary/50 hover:text-primary">#{tag.name}</Badge>
                </Link>
              ))}
            </div>
          ) : null}

          <div className="mt-10 flex flex-col justify-between gap-4 rounded-xl border bg-card p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                {initials(post.author.name)}
              </span>
              <div>
                <p className="text-sm font-semibold">{post.author.name}</p>
                <p className="text-xs text-muted-foreground">Editor at Folio Journal</p>
              </div>
            </div>
            <SocialShare url={articleUrl} title={post.title} />
          </div>

          <nav aria-label="More stories" className="mt-12 grid gap-4 border-t pt-8 sm:grid-cols-2">
            <div>
              {adjacent.previous ? (
                <Link href={`/blog/${adjacent.previous.slug}`} className="group block h-full rounded-xl border p-5 transition-colors hover:bg-accent/40">
                  <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <ArrowLeft className="h-3.5 w-3.5" /> Previous story
                  </span>
                  <span className="mt-2 block font-editorial text-lg font-semibold group-hover:text-primary">{adjacent.previous.title}</span>
                </Link>
              ) : <div className="hidden sm:block" />}
            </div>
            <div>
              {adjacent.next ? (
                <Link href={`/blog/${adjacent.next.slug}`} className="group flex h-full flex-col items-end rounded-xl border p-5 text-right transition-colors hover:bg-accent/40">
                  <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Next story <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                  <span className="mt-2 block font-editorial text-lg font-semibold group-hover:text-primary">{adjacent.next.title}</span>
                </Link>
              ) : <div className="hidden sm:block" />}
            </div>
          </nav>
        </div>
      </article>

      {related.length > 0 ? (
        <section aria-labelledby="related-heading" className="border-t bg-card/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
            <div className="mb-7 flex items-end justify-between gap-4">
              <h2 id="related-heading" className="font-editorial text-2xl font-semibold tracking-tight sm:text-3xl">
                Keep reading
              </h2>
              <Link href="/blog" className="text-sm font-medium text-primary hover:underline">All stories</Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((relatedPost) => (
                <PostCard key={relatedPost.id} post={relatedPost} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
