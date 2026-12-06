"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowUpDown, Eye, EyeOff, Loader2, MoreHorizontal, Pencil, Plus, Search, Trash2, UsersRound } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { ClientDTO } from "@/lib/admin-types";
import { cn } from "@/lib/utils";

import { api, refreshContent } from "../api";
import { ConfirmDialog } from "../confirm-dialog";
import { EmptyState, ErrorState, StatusBadge } from "../feedback";
import { useAllClients } from "../hooks";
import { PageHeader } from "../page-header";
import { ReorderList } from "../reorder-list";
import { Preview, Thumb } from "../thumb";
import { ClientSheet } from "./client-sheet";

const STATUSES = [
  { value: "all", label: "All" },
  { value: "published", label: "Visible" },
  { value: "hidden", label: "Hidden" },
] as const;

type Editing = { mode: "new" } | { mode: "edit"; client: ClientDTO } | null;

export function ClientsScreen() {
  const pathname = usePathname();
  const params = useSearchParams();
  const queryClient = useQueryClient();
  const query = useAllClients();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<(typeof STATUSES)[number]["value"]>("all");
  const [editing, setEditing] = useState<Editing>(null);
  const [reordering, setReordering] = useState(false);
  const [toDelete, setToDelete] = useState<ClientDTO | null>(null);

  // "Add a client" from elsewhere in the dashboard links here with ?new=1.
  const wantsNew = params.get("new") === "1";
  const [openedFromLink, setOpenedFromLink] = useState(false);
  if (wantsNew && !openedFromLink) {
    setOpenedFromLink(true);
    setEditing({ mode: "new" });
  } else if (!wantsNew && openedFromLink) {
    setOpenedFromLink(false);
  }
  useEffect(() => {
    if (wantsNew) window.history.replaceState(null, "", pathname);
  }, [wantsNew, pathname]);

  const toggle = useMutation({
    mutationFn: (client: ClientDTO) => api.patch<ClientDTO>(`/api/clients/${client.id}`, { isPublished: !client.isPublished }),
    onSuccess: ({ data }) => {
      toast.success(data.isPublished ? `${data.name} is shown on the site.` : `${data.name} is hidden from the site.`);
      refreshContent(queryClient);
    },
    onError: (error) => toast.error(error.message),
  });

  async function remove(client: ClientDTO) {
    try {
      const { message } = await api.delete(`/api/clients/${client.id}`);
      toast.success(message);
      refreshContent(queryClient);
    } catch (error) {
      toast.error((error as Error).message);
      throw error;
    }
  }

  const clients = query.data ?? [];
  const term = search.trim().toLowerCase();
  const shown = clients.filter(
    (c) => (status === "all" || c.isPublished === (status === "published")) && (!term || c.name.toLowerCase().includes(term)),
  );
  const visible = clients.filter((c) => c.isPublished && c.logo).length;

  if (reordering) return <ClientReorder clients={clients} onDone={() => setReordering(false)} />;

  return (
    <>
      <PageHeader
        title="Clients"
        description={
          query.data
            ? `${clients.length} client${clients.length === 1 ? "" : "s"} · ${visible} logo${visible === 1 ? "" : "s"} shown on the homepage, in this order.`
            : "Brands Faisal has worked with."
        }
        actions={
          <>
            <Button variant="outline" onClick={() => setReordering(true)} disabled={clients.length < 2}>
              <ArrowUpDown aria-hidden />
              Reorder
            </Button>
            <Button onClick={() => setEditing({ mode: "new" })}>
              <Plus aria-hidden />
              Add client
            </Button>
          </>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative min-w-0 flex-1 sm:max-w-xs">
          <span className="sr-only">Search clients</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-graphite" aria-hidden />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name" className="pl-9" />
        </label>
        <div role="radiogroup" aria-label="Visibility" className="flex h-10 shrink-0 rounded-lg border border-ink/12 bg-sheet p-1">
          {STATUSES.map((s) => (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={status === s.value}
              onClick={() => setStatus(s.value)}
              className={cn(
                "flex-1 rounded-md px-3.5 text-[0.875rem] transition-colors",
                status === s.value ? "bg-ink text-paper" : "text-graphite hover:text-ink",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {query.isPending ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-busy="true" aria-label="Loading clients">
          {Array.from({ length: 8 }, (_, i) => (
            <li key={i} className="aspect-[4/3] animate-pulse rounded-lg bg-ink/5" />
          ))}
        </ul>
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
      ) : clients.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="No clients yet"
          description="Add a client with their logo, or run the content migration to import the existing ones."
          action={<Button onClick={() => setEditing({ mode: "new" })}>Add client</Button>}
        />
      ) : shown.length === 0 ? (
        <EmptyState icon={Search} title="No clients match" description="Try another name, or show all clients." />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((client) => (
            <li key={client.id} className="group relative overflow-hidden rounded-lg border border-ink/10 bg-sheet transition-colors hover:border-ink/25">
              <div className={cn("relative aspect-[3/2] border-b border-ink/8", !client.isPublished && "opacity-45")}>
                {client.logo ? (
                  <Preview src={client.logo.url} alt="" width={360} className="absolute inset-0 bg-transparent [&_img]:p-[16%]" />
                ) : (
                  <span className="absolute inset-0 grid place-items-center text-[0.8125rem] text-graphite">No logo</span>
                )}
              </div>
              <div className="flex items-start gap-2 py-2.5 pr-1.5 pl-3.5">
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => setEditing({ mode: "edit", client })}
                    className="block max-w-full truncate text-left text-[0.9375rem] font-medium after:absolute after:inset-0 after:content-[''] focus-visible:outline-none group-has-[button:focus-visible]:underline"
                  >
                    {client.name}
                  </button>
                  <p className="mt-0.5 flex items-center gap-2 text-[0.8125rem] text-graphite">
                    {client.associatedProjects.length} project{client.associatedProjects.length === 1 ? "" : "s"}
                    {!client.isPublished && <StatusBadge tone="muted">Hidden</StatusBadge>}
                  </p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={<Button variant="ghost" size="icon-sm" className="relative z-10" aria-label={`Actions for ${client.name}`} />}
                  >
                    <MoreHorizontal aria-hidden />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52 bg-sheet p-1.5">
                    <DropdownMenuItem className="h-9 px-2.5" onClick={() => setEditing({ mode: "edit", client })}>
                      <Pencil aria-hidden /> Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem className="h-9 px-2.5" onClick={() => toggle.mutate(client)}>
                      {client.isPublished ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                      {client.isPublished ? "Hide from site" : "Show on site"}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" className="h-9 px-2.5" onClick={() => setToDelete(client)}>
                      <Trash2 aria-hidden /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ClientSheet
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        client={editing?.mode === "edit" ? editing.client : undefined}
      />

      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={`Delete “${toDelete?.name}”?`}
        description={
          toDelete?.associatedProjects.length
            ? `Its ${toDelete.associatedProjects.length} project${toDelete.associatedProjects.length === 1 ? " is" : "s are"} kept, just no longer linked to a client.`
            : "The client and its logo are removed."
        }
        confirmLabel="Delete client"
        onConfirm={() => remove(toDelete!)}
      />
    </>
  );
}

function ClientReorder({ clients, onDone }: { clients: ClientDTO[]; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [order, setOrder] = useState(clients);
  const changed = order.some((c, i) => c.id !== clients[i]?.id);

  const save = useMutation({
    mutationFn: () => api.patch("/api/clients", { order: order.map((c) => c.id) }),
    onSuccess: async ({ message }) => {
      toast.success(message);
      await refreshContent(queryClient);
      onDone();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <>
      <PageHeader
        eyebrow="Clients"
        title="Reorder clients"
        description="The order of the logos on the homepage. Drag a client by its handle, or use the arrows."
        actions={
          <>
            <Button variant="outline" onClick={onDone} disabled={save.isPending}>
              Cancel
            </Button>
            <Button onClick={() => save.mutate()} disabled={!changed || save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" aria-hidden />}
              Save order
            </Button>
          </>
        }
      />
      <div className="overflow-hidden rounded-lg border border-ink/10 bg-sheet">
        <ReorderList
          items={order}
          getId={(c) => c.id}
          label={(c) => c.name}
          onChange={setOrder}
          renderItem={(client) => (
            <div className="flex min-w-0 items-center gap-3">
              <Thumb src={client.logo?.url} size={40} fit="contain" className="bg-transparent" />
              <span className="min-w-0 flex-1 truncate font-medium">{client.name}</span>
              {!client.isPublished && (
                <span className="hidden sm:block">
                  <StatusBadge tone="muted">Hidden</StatusBadge>
                </span>
              )}
            </div>
          )}
        />
      </div>
    </>
  );
}
