import { FolderKanban, Images, Inbox, LayoutGrid, type LucideIcon, Settings2, Sparkles, UserRound, Users } from "lucide-react";

export type AdminNavItem = { label: string; href: string; icon: LucideIcon; match: (path: string) => boolean };

export const adminNav: AdminNavItem[] = [
  { label: "Overview", href: "/admin", icon: LayoutGrid, match: (p) => p === "/admin" },
  { label: "Projects", href: "/admin/projects", icon: FolderKanban, match: (p) => p.startsWith("/admin/projects") },
  { label: "Clients", href: "/admin/clients", icon: Users, match: (p) => p.startsWith("/admin/clients") },
  { label: "Selected Work", href: "/admin/selected-work", icon: Sparkles, match: (p) => p.startsWith("/admin/selected-work") },
  { label: "Messages", href: "/admin/messages", icon: Inbox, match: (p) => p.startsWith("/admin/messages") },
  { label: "Media Library", href: "/admin/media", icon: Images, match: (p) => p.startsWith("/admin/media") },
  { label: "Profile", href: "/admin/profile", icon: UserRound, match: (p) => p.startsWith("/admin/profile") },
  { label: "Settings", href: "/admin/settings", icon: Settings2, match: (p) => p.startsWith("/admin/settings") },
];
