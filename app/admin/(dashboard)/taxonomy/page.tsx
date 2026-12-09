import type { Metadata } from "next";
import { listAdminCategories, listAdminTags } from "@/lib/posts/queries";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CategoryManager } from "@/components/admin/category-manager";
import { TagManager } from "@/components/admin/tag-manager";

export const metadata: Metadata = { title: "Taxonomy" };

export default async function TaxonomyPage() {
  const [categories, tags] = await Promise.all([listAdminCategories(), listAdminTags()]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Organization</p>
        <h1 className="mt-2 font-editorial text-3xl font-semibold tracking-tight sm:text-4xl">Taxonomy</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Categories are broad editorial sections. Tags are flexible threads that can connect stories across sections.
          Deleting a category or tag never deletes its posts.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-editorial text-xl">Categories</CardTitle>
            <CardDescription>{categories.length} {categories.length === 1 ? "category" : "categories"} used to organize the journal.</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryManager
              categories={categories.map((category) => ({
                id: category.id,
                name: category.name,
                slug: category.slug,
                description: category.description,
                postCount: category.postCount,
              }))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-editorial text-xl">Tags</CardTitle>
            <CardDescription>{tags.length} {tags.length === 1 ? "tag" : "tags"} across all posts.</CardDescription>
          </CardHeader>
          <CardContent>
            <TagManager
              tags={tags.map((tag) => ({
                id: tag.id,
                name: tag.name,
                slug: tag.slug,
                postCount: tag.postCount,
              }))}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
