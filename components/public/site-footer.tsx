import Link from "next/link";

type CategoryLink = { name: string; slug: string };

export function SiteFooter({ categories }: { categories: CategoryLink[] }) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-card/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5 focus-visible:rounded-md">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                F
              </span>
              <span className="font-editorial text-2xl font-semibold tracking-tight">Folio</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              An independent journal about ideas, craft, and the quiet work of making things
              worth reading.
            </p>
            <p className="mt-6 text-xs text-muted-foreground">© {year} Folio Journal. All rights reserved.</p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Explore</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link className="text-muted-foreground hover:text-foreground focus-visible:underline" href="/blog">All stories</Link></li>
              <li><Link className="text-muted-foreground hover:text-foreground focus-visible:underline" href="/admin">Editor dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Topics</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.slice(0, 5).map((category) => (
                <li key={category.slug}>
                  <Link className="text-muted-foreground hover:text-foreground focus-visible:underline" href={`/blog?category=${category.slug}`}>
                    {category.name}
                  </Link>
                </li>
              ))}
              {categories.length === 0 ? <li className="text-muted-foreground">Coming soon</li> : null}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
