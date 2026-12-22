"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Inbox, Mail, MailOpen, Reply, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { MessageDTO } from "@/lib/admin-types";
import { cn } from "@/lib/utils";

import { api } from "../api";
import { ConfirmDialog } from "../confirm-dialog";
import { EmptyState, ErrorState, RowsSkeleton, StatusBadge } from "../feedback";
import { formatDate, timeAgo } from "../format";
import { PageHeader } from "../page-header";

const KEY = ["messages"] as const;

/** The contact form's inbox: newest first; opening a message marks it read. */
export function MessagesScreen() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: async () => (await api.get<MessageDTO[]>("/api/messages")).data });
  const [open, setOpen] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<MessageDTO | null>(null);

  const setRead = useMutation({
    mutationFn: ({ id, read }: { id: string; read: boolean }) => api.patch<MessageDTO>(`/api/messages/${id}`, { read }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
    onError: (error) => toast.error(error.message),
  });

  async function remove(message: MessageDTO) {
    try {
      const { message: text } = await api.delete(`/api/messages/${message.id}`);
      toast.success(text);
      queryClient.invalidateQueries({ queryKey: KEY });
    } catch (error) {
      toast.error((error as Error).message);
      throw error;
    }
  }

  function toggle(message: MessageDTO) {
    const opening = open !== message.id;
    setOpen(opening ? message.id : null);
    if (opening && !message.read) setRead.mutate({ id: message.id, read: true });
  }

  const messages = query.data ?? [];
  const unread = messages.filter((m) => !m.read).length;

  return (
    <>
      <PageHeader
        title="Messages"
        description={
          query.data
            ? `${messages.length} ${messages.length === 1 ? "message" : "messages"} from the contact form${unread ? `, ${unread} unread` : ""}.`
            : "Messages sent from the contact page."
        }
      />

      {query.isPending && <RowsSkeleton />}
      {query.isError && <ErrorState message={query.error.message} onRetry={() => query.refetch()} />}
      {query.isSuccess && messages.length === 0 && (
        <EmptyState
          icon={Inbox}
          title="No messages yet"
          description="Messages sent from the contact page will appear here."
        />
      )}

      {messages.length > 0 && (
        <ul className="divide-y divide-ink/10 rounded-lg border border-ink/10 bg-white/60">
          {messages.map((message) => {
            const expanded = open === message.id;
            return (
              <li key={message.id}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => toggle(message)}
                  className="flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-ink/[0.03]"
                >
                  <span
                    aria-hidden
                    className={cn("mt-2 size-2 shrink-0 rounded-full", message.read ? "bg-transparent" : "bg-signal")}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-3">
                      <span className={cn("text-[0.9375rem]", !message.read && "font-semibold")}>{message.name}</span>
                      <span className="text-[0.8125rem] text-graphite">{message.email}</span>
                    </span>
                    <span className={cn("mt-1 block text-[0.875rem] text-graphite", !expanded && "line-clamp-1")}>
                      {expanded ? null : message.message}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-[0.8125rem] text-graphite">
                    {!message.read && <StatusBadge tone="signal">New</StatusBadge>}
                    <time dateTime={message.createdAt} title={formatDate(message.createdAt)}>
                      {timeAgo(message.createdAt)}
                    </time>
                  </span>
                </button>

                {expanded && (
                  <div className="px-5 pb-5 pl-11">
                    <p className="text-[0.9375rem] leading-relaxed whitespace-pre-wrap">{message.message}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        nativeButton={false}
                        render={
                          <a href={`mailto:${message.email}?subject=${encodeURIComponent("Re: your message")}`} />
                        }
                      >
                        <Reply /> Reply by email
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setRead.mutate({ id: message.id, read: !message.read })}
                      >
                        {message.read ? <Mail /> : <MailOpen />} Mark as {message.read ? "unread" : "read"}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setToDelete(message)}>
                        <Trash2 /> Delete
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(value) => !value && setToDelete(null)}
        title="Delete this message?"
        description={toDelete ? `The message from ${toDelete.name} will be removed for good.` : ""}
        onConfirm={() => remove(toDelete!)}
      />
    </>
  );
}
