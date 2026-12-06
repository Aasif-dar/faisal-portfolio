import { z } from "zod";

import { adminRoute, ok, publicRoute, readJson, readQuery } from "@/lib/server/api";
import { getCurrentAdmin } from "@/lib/server/auth";
import { createClient, listClients, reorderClients } from "@/lib/server/services/clients";
import { publicClient } from "@/lib/server/services/public";
import { clientListQuerySchema } from "@/lib/validation/client";
import { reorderSchema } from "@/lib/validation/common";

/** List clients. Admins see hidden clients too; everyone else, published ones only. */
export const GET = publicRoute(async (request) => {
  const query = readQuery(request, clientListQuerySchema);
  if (await getCurrentAdmin()) return ok(await listClients(query));

  const page = await listClients({ ...query, status: "published" });
  return ok({ ...page, items: page.items.map(publicClient) });
});

export const POST = adminRoute(async (request) => {
  const client = await createClient(await readJson(request, z.unknown()));
  return ok(client, "Client added.", { status: 201 });
});

/** Reorder clients: { order: [id, …] }. */
export const PATCH = adminRoute(async (request) => {
  const { order } = await readJson(request, reorderSchema);
  await reorderClients(order);
  return ok(null, "Order saved.");
});
