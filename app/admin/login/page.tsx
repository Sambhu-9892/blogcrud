import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BookOpen, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/guard";
import { LoginForm } from "@/components/admin/login-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

type LoginPageProps = {
  searchParams: Promise<{ next?: string | string[] }>;
};

export default async function AdminLoginPage({ searchParams }: LoginPageProps) {
  const user = await getCurrentUser();
  if (user) redirect("/admin");

  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const nextPath =
    rawNext && rawNext.startsWith("/admin") && !rawNext.startsWith("//")
      ? rawNext.slice(0, 500)
      : undefined;

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-[oklch(0.22_0.03_45)] text-[oklch(0.95_0.01_80)] lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,oklch(0.55_0.14_35/0.45),transparent_45%),radial-gradient(circle_at_80%_80%,oklch(0.6_0.08_80/0.25),transparent_40%)]" aria-hidden="true" />
        <div className="relative p-12">
          <Link href="/" className="inline-flex items-center gap-2.5 focus-visible:rounded-md">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[oklch(0.72_0.13_52)] text-sm font-bold text-[oklch(0.19_0.02_45)]">
              F
            </span>
            <span className="font-editorial text-2xl font-semibold tracking-tight">Folio</span>
          </Link>
        </div>
        <div className="relative max-w-lg p-12">
          <BookOpen className="mb-6 h-8 w-8 text-[oklch(0.78_0.11_60)]" aria-hidden="true" />
          <blockquote className="font-editorial text-4xl font-medium leading-[1.15] tracking-tight">
            “The work of the editor is to make the reader feel that the writer is speaking
            directly to them.”
          </blockquote>
          <p className="mt-6 text-sm text-[oklch(0.78_0.02_80)]">The Folio editorial desk</p>
        </div>
        <div className="relative flex items-center gap-2 p-12 text-xs text-[oklch(0.7_0.02_80)]">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Protected by encrypted, HTTP-only sessions.
        </div>
      </section>

      <section className="flex flex-col justify-center px-5 py-12 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link href="/" className="inline-flex items-center gap-2 focus-visible:rounded-md">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">F</span>
              <span className="font-editorial text-xl font-semibold">Folio</span>
            </Link>
          </div>

          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Editorial desk</p>
          <h1 className="mt-3 font-editorial text-3xl font-semibold tracking-tight sm:text-4xl">
            Welcome back.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Sign in to write, edit, and publish stories.
          </p>

          <div className="mt-8">
            <LoginForm nextPath={nextPath} />
          </div>

          <Link href="/" className="mt-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground focus-visible:underline">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to the journal
          </Link>
        </div>
      </section>
    </div>
  );
}
