import { getCachedCategoriesWithCounts } from "@/lib/posts/cached";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";

export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  let categories: { name: string; slug: string }[] = [];
  try {
    const data = await getCachedCategoriesWithCounts();
    categories = data.filter((category) => category.postCount > 0).map(({ name, slug }) => ({ name, slug }));
  } catch {
    categories = [];
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <SiteHeader categories={categories} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter categories={categories} />
    </div>
  );
}
