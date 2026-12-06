import type { Metadata } from "next";

import { AdminProviders } from "@/components/admin/providers";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Dashboard" },
  robots: { index: false, follow: false },
};

/** The dashboard reads the session on every request, so navigations into it may wait on the server. */
export const instant = false;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AdminProviders>{children}</AdminProviders>;
}
