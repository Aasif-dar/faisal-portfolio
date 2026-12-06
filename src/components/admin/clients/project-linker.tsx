"use client";

import { Search } from "lucide-react";
import { useState } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { ProjectListItem } from "@/lib/admin-types";
import { cn } from "@/lib/utils";

import { StatusBadge } from "../feedback";
import { Thumb } from "../thumb";

/**
 * Choose the projects made for a client. A project has one client, so ticking
 * a project linked elsewhere moves it here; that is spelled out beside it.
 */
export function ProjectLinker({
  projects,
  value,
  onChange,
  clientId,
  loading,
  "aria-describedby": describedBy,
}: {
  projects: ProjectListItem[];
  value: string[];
  onChange: (ids: string[]) => void;
  clientId?: string;
  loading?: boolean;
  "aria-describedby"?: string;
}) {
  const [search, setSearch] = useState("");
  // Projects linked when the panel opened come first; ticking a box doesn't move rows.
  const [linkedAtStart] = useState(() => new Set(value));
  const selected = new Set(value);
  const term = search.trim().toLowerCase();
  const shown = projects
    .filter((p) => !term || p.title.toLowerCase().includes(term) || p.client?.name.toLowerCase().includes(term))
    .sort((a, b) => Number(linkedAtStart.has(b.id)) - Number(linkedAtStart.has(a.id)));

  function toggle(id: string, on: boolean) {
    onChange(on ? [...value, id] : value.filter((v) => v !== id));
  }

  return (
    <div className="overflow-hidden rounded-lg border border-ink/12 bg-sheet">
      <label className="relative block border-b border-ink/8">
        <span className="sr-only">Search projects</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-graphite" aria-hidden />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search projects"
          className="h-10 rounded-none border-0 pl-9 focus-visible:ring-0"
          aria-describedby={describedBy}
        />
      </label>
      <ul className="max-h-64 divide-y divide-ink/6 overflow-y-auto" aria-label="Projects">
        {loading ? (
          <li className="px-3 py-4 text-[0.875rem] text-graphite">Loading projects…</li>
        ) : shown.length === 0 ? (
          <li className="px-3 py-4 text-[0.875rem] text-graphite">No projects match.</li>
        ) : (
          shown.map((project) => {
            const checked = selected.has(project.id);
            const elsewhere = project.client && project.client.id !== clientId ? project.client.name : null;
            return (
              <li key={project.id}>
                <label className={cn("flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-paper/60", checked && "bg-paper/40")}>
                  <Checkbox checked={checked} onCheckedChange={(on) => toggle(project.id, on)} />
                  <Thumb src={project.coverImage?.url} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.875rem] font-medium">{project.title}</span>
                    {elsewhere && (
                      <span className={cn("block truncate text-[0.75rem]", checked ? "text-signal-deep" : "text-graphite")}>
                        {checked ? `Moves here from ${elsewhere}` : `Linked to ${elsewhere}`}
                      </span>
                    )}
                  </span>
                  {!project.isPublished && <StatusBadge tone="draft">Draft</StatusBadge>}
                </label>
              </li>
            );
          })
        )}
      </ul>
      <p className="border-t border-ink/8 bg-paper/40 px-3 py-2 text-[0.8125rem] text-graphite" aria-live="polite">
        {value.length === 0 ? "No projects linked" : `${value.length} project${value.length === 1 ? "" : "s"} linked`}
      </p>
    </div>
  );
}
