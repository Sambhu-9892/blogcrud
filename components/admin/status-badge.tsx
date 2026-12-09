import type { PostStatus } from "@prisma/client";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<PostStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  UNPUBLISHED: "Unpublished",
};

const STATUS_STYLES: Record<PostStatus, string> = {
  DRAFT: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  PUBLISHED: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  UNPUBLISHED: "border-zinc-500/25 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400",
};

export function StatusBadge({ status, className }: { status: PostStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium", STATUS_STYLES[status], className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  );
}

export { STATUS_LABELS };
