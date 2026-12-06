"use client";

import { createContext, type ReactNode, use } from "react";

import type { AdminSession } from "@/lib/server/auth";

const SessionContext = createContext<AdminSession | null>(null);

export function AdminSessionProvider({ admin, children }: { admin: AdminSession; children: ReactNode }) {
  return <SessionContext value={admin}>{children}</SessionContext>;
}

/** The signed-in admin, as validated on the server for this page. */
export function useAdmin(): AdminSession {
  const admin = use(SessionContext);
  if (!admin) throw new Error("useAdmin must be used inside the dashboard.");
  return admin;
}

/** A greeting with the signed-in admin's name. */
export function Welcome({ suffix }: { suffix: string }) {
  const admin = useAdmin();
  return (
    <>
      Welcome back, {admin.name}. {suffix}
    </>
  );
}
