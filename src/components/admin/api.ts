"use client";

import type { QueryClient } from "@tanstack/react-query";

import type { ApiResponse } from "@/lib/api-types";

/** An API error with the server's message and any field errors, for forms and toasts. */
export class ApiClientError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";

async function request<T>(method: Method, path: string, body?: unknown): Promise<{ data: T; message: string }> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiClientError("Could not reach the server. Check your connection and try again.", 0);
  }

  const json = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (response.status === 401 && !path.startsWith("/api/auth/")) {
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    // A full load on purpose: it drops every cached query from the ended session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/admin/login?next=${next}`);
    throw new ApiClientError("Your session has ended. Please sign in again.", 401);
  }
  if (!json || !json.success) {
    throw new ApiClientError(json?.message ?? "Something went wrong. Please try again.", response.status, json && !json.success ? json.errors : undefined);
  }
  return { data: json.data, message: json.message };
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  delete: <T>(path: string) => request<T>("DELETE", path),
};

/** Query string from an object, skipping empty values. */
export function qs(params: Record<string, string | number | undefined | null>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const s = search.toString();
  return s ? `?${s}` : "";
}

/**
 * After projects, clients, categories or media change, refresh every view that
 * shows them: lists, open editors, selected work, usage in the media library.
 */
export function refreshContent(queryClient: QueryClient) {
  const affected = new Set(["projects", "project", "selected-work", "clients", "client", "categories", "media"]);
  return queryClient.invalidateQueries({ predicate: (query) => affected.has(String(query.queryKey[0])) });
}

export const queryKeys = {
  projects: (params?: object) => ["projects", params ?? {}] as const,
  project: (id: string) => ["project", id] as const,
  clients: (params?: object) => ["clients", params ?? {}] as const,
  categories: ["categories"] as const,
  selectedWork: ["selected-work"] as const,
  media: (params?: object) => ["media", params ?? {}] as const,
  settings: ["settings"] as const,
  profile: ["profile"] as const,
};
