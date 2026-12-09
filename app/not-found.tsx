import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">404 — Not found</p>
      <h1 className="mt-4 font-editorial text-5xl font-semibold tracking-tight sm:text-6xl">Off the page.</h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
        The story you are looking for has moved, been unpublished, or never existed.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild><Link href="/">Back home</Link></Button>
        <Button asChild variant="outline"><Link href="/blog">Browse stories</Link></Button>
      </div>
    </div>
  );
}
