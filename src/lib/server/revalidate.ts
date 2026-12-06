import "server-only";

import { revalidateTag } from "next/cache";

import type { CacheTag } from "@/lib/cache-tags";

/**
 * Expire public cached data after an admin change. `expire: 0` means the next
 * visitor gets fresh content instead of one stale render, which is what an
 * editor expects after pressing Publish. Admin changes are rare, so the extra
 * regeneration costs nothing noticeable.
 */
export function invalidate(...tags: CacheTag[]) {
  for (const tag of new Set(tags)) {
    try {
      revalidateTag(tag, { expire: 0 });
    } catch (error) {
      // Outside a request (scripts), there is no cache to clear.
      if (process.env.NEXT_RUNTIME) console.error(`[cache] Could not revalidate "${tag}"`, error);
    }
  }
}
