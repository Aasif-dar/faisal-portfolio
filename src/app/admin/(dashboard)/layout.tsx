import { Suspense } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { AdminSessionProvider } from "@/components/admin/session-context";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdminPage } from "@/lib/server/auth";

/**
 * Every dashboard page renders inside this gate. The session is checked on
 * the server against the database before any of the dashboard is sent; pages
 * that load data on the server check again themselves, and every API route
 * checks on its own.
 */
export default function DashboardLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}

async function Gate({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage();
  return (
    <AdminSessionProvider admin={admin}>
      <AdminShell>{children}</AdminShell>
    </AdminSessionProvider>
  );
}

function ShellSkeleton() {
  return (
    <div className="min-h-svh bg-paper lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]" aria-busy="true" aria-label="Loading the dashboard">
      <div className="hidden border-r border-ink/10 px-6 py-6 lg:block">
        <Skeleton className="h-5 w-24 bg-ink/8" />
        <div className="mt-9 space-y-3">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-4 w-32 bg-ink/6" />
          ))}
        </div>
      </div>
      <div className="px-4 py-10 sm:px-6 md:px-8 lg:px-10">
        <Skeleton className="h-8 w-56 bg-ink/8" />
        <Skeleton className="mt-4 h-4 w-80 max-w-full bg-ink/6" />
      </div>
    </div>
  );
}
