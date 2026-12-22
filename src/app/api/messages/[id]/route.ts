import { z } from "zod";

import { adminRoute, ok, readJson } from "@/lib/server/api";
import { deleteMessage, setMessageRead } from "@/lib/server/services/messages";

type Context = { params: Promise<{ id: string }> };

export const PATCH = adminRoute<Context>(async (request, { params }) => {
  const { read } = await readJson(request, z.object({ read: z.boolean() }));
  return ok(await setMessageRead((await params).id, read), read ? "Marked as read." : "Marked as unread.");
});

export const DELETE = adminRoute<Context>(async (_request, { params }) => {
  await deleteMessage((await params).id);
  return ok(null, "Message deleted.");
});
