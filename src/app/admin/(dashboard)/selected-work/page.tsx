import type { Metadata } from "next";

import { SelectedWorkScreen } from "@/components/admin/selected-work/selected-work-screen";

export const metadata: Metadata = { title: "Selected work" };

export default function SelectedWorkPage() {
  return <SelectedWorkScreen />;
}
