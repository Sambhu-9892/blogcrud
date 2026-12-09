"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Hash, Loader2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createTagAction,
  deleteTagAction,
  updateTagFormAction,
} from "@/app/actions/taxonomy";
import { emptyFormState } from "@/lib/validation";
import { slugify } from "@/lib/slug";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export type TagRow = {
  id: string;
  name: string;
  slug: string;
  postCount: number;
};

function CreateTagForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(createTagAction, emptyFormState);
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
        <Label htmlFor="new-tag-name">New tag</Label>
        <Input
          id="new-tag-name"
          name="name"
          onChange={(event) => {
            if (!slugManualRef.current && slugInputRef.current) {
              slugInputRef.current.value = slugify(event.target.value);
            }
          }}
          placeholder="attention"
          required
          maxLength={40}
        />
        {state.fieldErrors?.name ? <p className="text-xs text-destructive">{state.fieldErrors.name}</p> : null}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="new-tag-slug">Slug</Label>
        <Input
          ref={slugInputRef}
          id="new-tag-slug"
          name="slug"
          onChange={(event) => {
            slugManualRef.current = true;
            event.target.value = slugify(event.target.value);
          }}
          placeholder="attention"
        />
        {state.fieldErrors?.slug ? <p className="text-xs text-destructive">{state.fieldErrors.slug}</p> : null}
      </div>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Hash className="h-3.5 w-3.5" />}
        Add tag
      </Button>
    </form>
  );
}

function EditTagDialog({
  tag,
  open,
  onOpenChange,
}: {
  tag: TagRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(updateTagFormAction, emptyFormState);
  const [name, setName] = useState(tag.name);
  const [slug, setSlug] = useState(tag.slug);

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
          <DialogTitle>Edit tag</DialogTitle>
          <DialogDescription>Rename this tag across every post that uses it.</DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="id" value={tag.id} />
          <div className="space-y-2">
            <Label htmlFor={`tag-name-${tag.id}`}>Name</Label>
            <Input
              id={`tag-name-${tag.id}`}
              name="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (slug === slugify(tag.name)) setSlug(slugify(event.target.value));
              }}
              required
              maxLength={40}
            />
            {state.fieldErrors?.name ? <p className="text-xs text-destructive">{state.fieldErrors.name}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor={`tag-slug-${tag.id}`}>Slug</Label>
            <Input id={`tag-slug-${tag.id}`} name="slug" value={slug} onChange={(event) => setSlug(slugify(event.target.value))} required />
            {state.fieldErrors?.slug ? <p className="text-xs text-destructive">{state.fieldErrors.slug}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save tag
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteTagButton({ tag }: { tag: TagRow }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteTagAction(tag.id);
      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message ?? "The tag could not be deleted.");
      }
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive" aria-label={`Delete tag ${tag.name}`}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “#{tag.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            The tag will be removed from {tag.postCount} {tag.postCount === 1 ? "post" : "posts"}. The posts are kept.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            onClick={(event) => { event.preventDefault(); handleDelete(); }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {pending ? "Deleting…" : "Delete tag"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function TagManager({ tags }: { tags: TagRow[] }) {
  const [editing, setEditing] = useState<TagRow | null>(null);

  return (
    <div className="space-y-4">
      <CreateTagForm />
      {tags.length > 0 ? (
        <ul className="divide-y rounded-lg border">
          {tags.map((tag) => (
            <li key={tag.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <span className="font-medium">#{tag.name}</span>
                <Badge variant="muted" className="font-normal">{tag.postCount}</Badge>
              </div>
              <div className="flex shrink-0 items-center">
                <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditing(tag)} aria-label={`Edit tag ${tag.name}`}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <DeleteTagButton tag={tag} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          No tags yet. Tags are also created automatically when you add them to a post.
        </p>
      )}

      {editing ? (
        <EditTagDialog
          key={editing.id}
          tag={editing}
          open={Boolean(editing)}
          onOpenChange={(open) => { if (!open) setEditing(null); }}
        />
      ) : null}
    </div>
  );
}
