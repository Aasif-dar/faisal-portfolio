"use client";

import { ArrowUpRight, LogOut, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import { api } from "./api";
import { adminNav } from "./nav";
import { useAdmin } from "./session-context";

/**
 * The dashboard frame: a quiet sidebar on wide screens, a top bar with a
 * drawer on phones and tablets. The content column holds each page.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-svh bg-paper lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-svh border-r border-ink/10 lg:block">
        <SidebarBody />
      </aside>

      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-ink/10 bg-paper/90 px-4 backdrop-blur-md lg:hidden">
        <Wordmark />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="-mr-2 grid size-11 place-items-center rounded-md hover:bg-ink/5"
          aria-label="Open navigation"
          aria-expanded={open}
        >
          <Menu className="size-5" aria-hidden />
        </button>
      </header>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-[min(19rem,86vw)] gap-0 bg-paper p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarBody onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <main id="admin-main" className="min-w-0">
        <div className="mx-auto w-full max-w-[78rem] px-4 pt-6 pb-16 sm:px-6 md:px-8 lg:px-10 lg:pt-10">{children}</div>
      </main>
    </div>
  );
}

function Wordmark() {
  return (
    <Link href="/admin" className="flex min-h-11 items-baseline gap-2">
      <span className="font-wide text-[1.125rem] font-bold tracking-[-0.03em]">Faisal</span>
      <span className="label text-[0.6875rem] text-graphite">Studio</span>
    </Link>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const admin = useAdmin();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await api.post("/api/auth/logout");
      router.replace("/admin/login");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Please try again.");
      setSigningOut(false);
    }
  }

  return (
    <div className="flex h-full flex-col px-4 py-5">
      <div className="px-2">
        <Wordmark />
      </div>

      <nav aria-label="Dashboard" className="mt-7 flex-1">
        <ul className="space-y-0.5">
          {adminNav.map((item) => {
            const active = item.match(pathname);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-10 items-center gap-3 rounded-md px-3 text-[0.9375rem] transition-colors",
                    active ? "bg-sheet font-medium text-ink shadow-[0_1px_0_rgb(17_17_16/0.04)]" : "text-graphite hover:bg-ink/4.5 hover:text-ink",
                  )}
                >
                  {active && <span aria-hidden className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-signal" />}
                  <item.icon className="size-4 shrink-0" aria-hidden />
                  {item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-[0.9375rem] text-graphite transition-colors hover:bg-ink/4.5 hover:text-ink disabled:opacity-60"
            >
              <LogOut className="size-4 shrink-0" aria-hidden />
              {signingOut ? "Signing out…" : "Logout"}
            </button>
          </li>
        </ul>
      </nav>

      <div className="space-y-4 border-t border-ink/10 px-2 pt-4">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex min-h-9 items-center justify-between text-[0.875rem] text-graphite hover:text-ink"
        >
          View site
          <ArrowUpRight className="size-4" aria-hidden />
        </a>
        <div className="min-w-0">
          <p className="truncate text-[0.875rem] font-medium">{admin.name}</p>
          <p className="truncate text-[0.8125rem] text-graphite">{admin.email}</p>
        </div>
      </div>
    </div>
  );
}
