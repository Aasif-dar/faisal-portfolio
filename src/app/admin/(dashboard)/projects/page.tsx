import type { Metadata } from "next";
import { Suspense } from "react";

import { RowsSkeleton } from "@/components/admin/feedback";
import { ProjectsScreen } from "@/components/admin/projects/projects-screen";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return (
    <Suspense fallback={<RowsSkeleton />}>
      <ProjectsScreen />
    </Suspense>
  );
}
