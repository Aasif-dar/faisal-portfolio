"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import type { CategoryDTO, ClientDTO, ProjectDTO, ProjectListItem, SelectedWorkDTO, SettingsDTO } from "@/lib/admin-types";
import type { Paginated } from "@/lib/api-types";

import { api, qs, queryKeys } from "./api";

export type ProjectListParams = {
  page?: number;
  pageSize?: number;
  q?: string;
  status?: "all" | "published" | "draft";
  category?: string;
  sort?: "order" | "updated" | "title" | "year";
};

export function useProjects(params: ProjectListParams) {
  return useQuery({
    queryKey: queryKeys.projects(params),
    queryFn: async () => (await api.get<Paginated<ProjectListItem>>(`/api/projects${qs(params)}`)).data,
    placeholderData: (previous) => previous,
  });
}

export function useProject(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.project(id ?? "new"),
    queryFn: async () => (await api.get<ProjectDTO>(`/api/projects/${id}`)).data,
    enabled: Boolean(id),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: async () => (await api.get<CategoryDTO[]>("/api/categories")).data,
  });
}

/** Every client, for pickers. */
export function useAllClients() {
  return useQuery({
    queryKey: queryKeys.clients({ all: true }),
    queryFn: async () => (await api.get<Paginated<ClientDTO>>("/api/clients?pageSize=100")).data.items,
  });
}

/** Every project, for pickers. */
export function useAllProjects() {
  return useQuery({
    queryKey: queryKeys.projects({ all: true }),
    queryFn: async () => (await api.get<Paginated<ProjectListItem>>("/api/projects?pageSize=100&sort=order")).data.items,
  });
}

/** The homepage's selected work: chosen projects in order, the limit, and the published ones that could join. */
export function useSelectedWork() {
  return useQuery({
    queryKey: queryKeys.selectedWork,
    queryFn: async () => (await api.get<SelectedWorkDTO>("/api/selected-work")).data,
  });
}

export function useSettings() {
  return useQuery({
    queryKey: queryKeys.settings,
    queryFn: async () => (await api.get<SettingsDTO>("/api/settings")).data,
  });
}

/** A value that settles after the user stops typing. */
export function useDebounced<T>(value: T, delay = 300) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return settled;
}

/** Warn before leaving the page with unsaved changes. */
export function useUnsavedChangesWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
}
