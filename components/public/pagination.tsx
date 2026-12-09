import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, buildQueryString } from "@/lib/utils";

type PaginationProps = {
  page: number;
  totalPages: number;
  basePath: string;
  params?: Record<string, string | undefined>;
  className?: string;
};

function pageHref(basePath: string, params: PaginationProps["params"], page: number): string {
  return `${basePath}${buildQueryString({ ...params, page: page === 1 ? undefined : page })}`;
}

export function Pagination({ page, totalPages, basePath, params, className }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages: Array<number | "gap"> = [];
  for (let candidate = 1; candidate <= totalPages; candidate += 1) {
    if (candidate === 1 || candidate === totalPages || Math.abs(candidate - page) <= 1) {
      pages.push(candidate);
    } else if (pages[pages.length - 1] !== "gap") {
      pages.push("gap");
    }
  }

  return (
    <nav aria-label="Pagination" className={cn("flex items-center justify-center gap-1.5", className)}>
      {page > 1 ? (
        <Link
          href={pageHref(basePath, params, page - 1)}
          className="inline-flex h-9 items-center gap-1 rounded-md border px-3 text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          rel="prev"
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Previous</span>
        </Link>
      ) : (
        <span aria-disabled="true" className="inline-flex h-9 cursor-not-allowed items-center gap-1 rounded-md border px-3 text-sm font-medium opacity-40">
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Previous</span>
        </span>
      )}

      <div className="flex items-center gap-1">
        {pages.map((candidate, index) =>
          candidate === "gap" ? (
            <span key={`gap-${index}`} className="px-1 text-muted-foreground" aria-hidden="true">
              …
            </span>
          ) : (
            <Link
              key={candidate}
              href={pageHref(basePath, params, candidate)}
              aria-current={candidate === page ? "page" : undefined}
              className={cn(
                "inline-flex h-9 min-w-9 items-center justify-center rounded-md border px-2 text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                candidate === page && "border-primary bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              {candidate}
            </Link>
          ),
        )}
      </div>

      {page < totalPages ? (
        <Link
          href={pageHref(basePath, params, page + 1)}
          className="inline-flex h-9 items-center gap-1 rounded-md border px-3 text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          rel="next"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" />
        </Link>
      ) : (
        <span aria-disabled="true" className="inline-flex h-9 cursor-not-allowed items-center gap-1 rounded-md border px-3 text-sm font-medium opacity-40">
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
    </nav>
  );
}
