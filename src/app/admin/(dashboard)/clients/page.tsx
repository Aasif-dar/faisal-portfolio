import type { Metadata } from "next";
import { Suspense } from "react";

import { ClientsScreen } from "@/components/admin/clients/clients-screen";
import { RowsSkeleton } from "@/components/admin/feedback";

export const metadata: Metadata = { title: "Clients" };

export default function ClientsPage() {
  return (
    <Suspense fallback={<RowsSkeleton />}>
      <ClientsScreen />
    </Suspense>
  );
}
