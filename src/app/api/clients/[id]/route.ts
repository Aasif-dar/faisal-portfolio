import { z } from "zod";

import { adminRoute, ok, readJson } from "@/lib/server/api";
import { deleteClient, getClient, updateClient } from "@/lib/server/services/clients";

type Context = RouteContext<"/api/clients/[id]">;

export const GET = adminRoute<Context>(async (_request, { params }) => {
  return ok(await getClient((await params).id));
});

export const PATCH = adminRoute<Context>(async (request, { params }) => {
  const client = await updateClient((await params).id, await readJson(request, z.record(z.string(), z.unknown())));
  return ok(client, "Client saved.");
});

/** Projects made for the client are kept; they are only unlinked. */
export const DELETE = adminRoute<Context>(async (_request, { params }) => {
  const { unlinkedProjects } = await deleteClient((await params).id);
  return ok(
    { unlinkedProjects },
    unlinkedProjects
      ? `Client deleted. ${unlinkedProjects} project${unlinkedProjects === 1 ? " was" : "s were"} kept and unlinked.`
      : "Client deleted.",
  );
});
