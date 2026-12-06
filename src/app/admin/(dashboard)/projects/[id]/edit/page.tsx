import type { Metadata } from "next";
import { Suspense } from "react";

import { EditorSkeleton, EditProject } from "@/components/admin/projects/edit-project";

export const metadata: Metadata = { title: "Edit project" };

/** The id is read inside the boundary, so the rest of the route stays in the shared prefetch. */
export default function EditProjectPage({ params }: PageProps<"/admin/projects/[id]/edit">) {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <EditProjectById params={params} />
    </Suspense>
  );
}

async function EditProjectById({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditProject id={id} />;
}
