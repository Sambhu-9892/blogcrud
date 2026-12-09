import Link from "next/link";
import type { BlogPost } from "@/lib/posts/queries";
import { formatShortDate, readingTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { PostImage } from "@/components/public/post-image";

type PostCardProps = {
  post: BlogPost;
  featured?: boolean;
  priority?: boolean;
};

export function PostCard({ post, featured = false, priority = false }: PostCardProps) {
  if (featured) {
    return (
      <article className="group grid gap-7 border-b border-border pb-10 md:grid-cols-[1.15fr_1fr] md:items-center md:gap-12">
        <Link href={`/blog/${post.slug}`} className="block focus-visible:rounded-xl" aria-label={post.title}>
          <PostImage
            src={post.featuredImage}
            alt={post.title}
            className="aspect-[16/10] rounded-xl"
            sizes="(max-width: 768px) 100vw, 55vw"
            priority={priority}
          />
        </Link>
        <div className="flex flex-col items-start gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {post.categories[0] ? (
              <Link href={`/blog?category=${post.categories[0].slug}`} className="focus-visible:rounded-full">
                <Badge variant="secondary" className="uppercase tracking-wider">
                  {post.categories[0].name}
                </Badge>
              </Link>
            ) : (
              <Badge variant="secondary" className="uppercase tracking-wider">Journal</Badge>
            )}
            <span className="text-xs text-muted-foreground">
              {post.publishedAt ? formatShortDate(post.publishedAt) : ""} · {readingTime(post.content)} min read
            </span>
          </div>
          <h2 className="font-editorial text-3xl font-semibold leading-[1.12] tracking-tight text-balance sm:text-4xl">
            <Link href={`/blog/${post.slug}`} className="transition-colors hover:text-primary">
              {post.title}
            </Link>
          </h2>
          <p className="line-clamp-3 text-[0.95rem] leading-relaxed text-muted-foreground">
            {post.excerpt}
          </p>
          <div className="flex items-center gap-3 pt-1">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
              {post.author.name.slice(0, 1)}
            </span>
            <span className="text-sm font-medium">{post.author.name}</span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-border/80 bg-card transition-all duration-300 hover:-translate-y-0.5 hover:border-border hover:shadow-md">
      <Link href={`/blog/${post.slug}`} className="block" aria-label={post.title}>
        <PostImage
          src={post.featuredImage}
          alt={post.title}
          className="aspect-[4/3]"
          priority={priority}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center gap-2 text-xs">
          {post.categories[0] ? (
            <Link href={`/blog?category=${post.categories[0].slug}`} className="font-medium text-primary hover:underline focus-visible:rounded-sm">
              {post.categories[0].name}
            </Link>
          ) : (
            <span className="font-medium text-primary">Journal</span>
          )}
          <span aria-hidden="true" className="text-muted-foreground">·</span>
          <time dateTime={post.publishedAt?.toISOString()} className="text-muted-foreground">
            {post.publishedAt ? formatShortDate(post.publishedAt) : ""}
          </time>
        </div>
        <h3 className="font-editorial text-xl font-semibold leading-snug tracking-tight">
          <Link href={`/blog/${post.slug}`} className="transition-colors hover:text-primary">
            {post.title}
          </Link>
        </h3>
        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{post.excerpt}</p>
        <div className="mt-auto flex items-center justify-between pt-3 text-xs text-muted-foreground">
          <span className="font-medium text-foreground/80">{post.author.name}</span>
          <span>{readingTime(post.content)} min read</span>
        </div>
      </div>
    </article>
  );
}
