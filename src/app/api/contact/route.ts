import { ok, publicRoute, readJson } from "@/lib/server/api";
import { clientIp } from "@/lib/server/auth";
import { createMessage } from "@/lib/server/services/messages";
import { contactSchema } from "@/lib/validation/contact";

/** The public contact form. Messages are kept for the dashboard's inbox. */
export const POST = publicRoute(async (request) => {
  await createMessage(await readJson(request, contactSchema), clientIp(request.headers));
  return ok(null, "Thanks, your message is on its way.", { status: 201 });
});
