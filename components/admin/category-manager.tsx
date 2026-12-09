"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FolderPlus, Loader2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryFormAction,
} from "@/app/actions/taxonomy";
import { emptyFormState } from "@/lib/validation";
import { slugify } from "@/lib/slug";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  postCount: number;
};

function CreateCategoryForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(createCategoryAction, emptyFormState);
  const slugInputRef = useRef<HTMLInputElement>(null);
  const slugManualRef = useRef(false);

  useEffect(() => {
    if (!state.message) return;
    if (state.ok) {
      toast.success(state.message);
      formRef.current?.reset();
      slugManualRef.current = false;
      router.refresh();
    } else {
      toast.error(state.message);
    }
  }, [state, router]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3 rounded-lg border bg-muted/20 p-4">
      <div className="space-y-1.5">
        <Label htmlFor="new-category-name">New category</Label>
        <Input
          id="new-category-name"
          name="name"
          onChange={(event) => {
            if (!slugManualRef.current && slugInputRef.current) {
              slugInputRef.current.value = slugify(event.target.value);
            }
          }}
          placeholder="Design"
          required
          maxLength={60}
          aria-invalid={Boolean(state.fieldErrors?.name)}
        />
        {state.fieldErrors?.name ? <p className="text-xs text-destructive">{state.fieldErrors.name}</p> : null}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="new-category-slug">Slug</Label>
          <Input
            ref={slugInputRef}
            id="new-category-slug"
            name="slug"
            onChange={(event) => {
              slugManualRef.current = true;
              event.target.value = slugify(event.target.value);
            }}
            placeholder="design"
            aria-invalid={Boolean(state.fieldErrors?.slug)}
          />
          {state.fieldErrors?.slug ? <p className="text-xs text-destructive">{state.fieldErrors.slug}</p> : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="new-category-description">Description <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <Input id="new-category-description" name="description" placeholder="A short description" maxLength={300} />
        </div>
      </div>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FolderPlus className="h-3.5 w-3.5" />}
        Add category
      </Button>
    </form>
  );
}

function EditCategoryDialog({
  category,
  open,
  onOpenChange,
}: {
  category: CategoryRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(updateCategoryFormAction, emptyFormState);
  const [name, setName] = useState(category.name);
  const [slug, setSlug] = useState(category.slug);

  useEffect(() => {
    if (!state.message) return;
    if (state.ok) {
      toast.success(state.message);
      onOpenChange(false);
      router.refresh();
    } else {
      toast.error(state.message);
    }
  }, [state, onOpenChange, router]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit category</DialogTitle>
          <DialogDescription>Update how this topic appears across the journal.</DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="id" value={category.id} />
          <div className="space-y-2">
            <Label htmlFor={`category-name-${category.id}`}>Name</Label>
            <Input
              id={`category-name-${category.id}`}
              name="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (slug === slugify(category.name)) setSlug(slugify(event.target.value));
              }}
              required
              maxLength={60}
            />
            {state.fieldErrors?.name ? <p className="text-xs text-destructive">{state.fieldErrors.name}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor={`category-slug-${category.id}`}>Slug</Label>
            <Input
              id={`category-slug-${category.id}`}
              name="slug"
              value={slug}
              onChange={(event) => setSlug(slugify(event.target.value))}
              required
            />
            {state.fieldErrors?.slug ? <p className="text-xs text-destructive">{state.fieldErrors.slug}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor={`category-description-${category.id}`}>Description</Label>
            <Textarea
              id={`category-description-${category.id}`}
              name="description"
              defaultValue={category.description ?? ""}
              maxLength={300}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save category
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteCategoryButton({ category }: { category: CategoryRow }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteCategoryAction(category.id);
      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message ?? "The category could not be deleted.");
      }
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive" aria-label={`Delete category ${category.name}`}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{category.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            The category will be removed from {category.postCount} {category.postCount === 1 ? "post" : "posts"}. The posts themselves are kept.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            onClick={(event) => { event.preventDefault(); handleDelete(); }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {pending ? "Deleting…" : "Delete category"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function CategoryManager({ categories }: { categories: CategoryRow[] }) {
  const [editing, setEditing] = useState<CategoryRow | null>(null);

  return (
    <div className="space-y-4">
      <CreateCategoryForm />
      {categories.length > 0 ? (
        <ul className="divide-y rounded-lg border">
          {categories.map((category) => (
            <li key={category.id} className="flex items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{category.name}</p>
                  <Badge variant="muted" className="font-normal">{category.postCount} {category.postCount === 1 ? "post" : "posts"}</Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">/blog?category={category.slug}</p>
                {category.description ? <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{category.description}</p> : null}
              </div>
              <div className="flex shrink-0 items-center">
                <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditing(category)} aria-label={`Edit category ${category.name}`}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <DeleteCategoryButton category={category} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          No categories yet. Add the first topic above.
        </p>
      )}

      {editing ? (
        <EditCategoryDialog
          key={editing.id}
          category={editing}
          open={Boolean(editing)}
          onOpenChange={(open) => { if (!open) setEditing(null); }}
        />
      ) : null}
    </div>
  );
}
