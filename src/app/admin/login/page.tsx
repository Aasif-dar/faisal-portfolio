import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="grid min-h-svh place-items-center bg-plate px-5 py-12">
      <div className="w-full max-w-[25rem]">
        <div className="mb-8 flex items-baseline gap-2.5">
          <span className="font-wide text-[1.5rem] font-bold tracking-[-0.03em]">Faisal</span>
          <span className="label text-graphite">Studio</span>
        </div>

        <div className="rounded-lg border border-ink/10 bg-sheet p-6 shadow-[0_1px_2px_rgb(17_17_16/0.04),0_24px_48px_-28px_rgb(17_17_16/0.25)] sm:p-8">
          <h1 className="font-wide text-[1.25rem] font-bold tracking-[-0.02em] uppercase">Sign in</h1>
          <p className="mt-2 mb-7 text-[0.9375rem] text-graphite">Manage the portfolio: projects, clients and selected work.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>

        <Link href="/" className="mt-6 inline-flex min-h-11 items-center gap-2 text-[0.875rem] text-graphite hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden />
          Back to the site
        </Link>
      </div>
    </main>
  );
}
