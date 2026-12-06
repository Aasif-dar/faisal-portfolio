import type { Metadata } from "next";

import { ProfileScreen } from "@/components/admin/profile/profile-screen";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return <ProfileScreen />;
}
