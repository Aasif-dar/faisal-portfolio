import { adminRoute, ok } from "@/lib/server/api";
import { listMessages } from "@/lib/server/services/messages";

/** The inbox: contact form messages, newest first. Admins only. */
export const GET = adminRoute(async () => ok(await listMessages()));
