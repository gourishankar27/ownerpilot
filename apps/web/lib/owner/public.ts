import { cache } from "react";

import type { PublicCard } from "@ownerpilot/contracts";

import { serverApi } from "@/lib/server-api";

/** Reads something anyone with the link may see. Null when it is not shared. */
async function loadPublic<T>(path: string): Promise<T | null> {
  const response = await serverApi({ id: "visitor" })(
    `/api/work/public${path}`,
  );
  if (response.status === 404) return null;
  if (!response.ok)
    throw new Error(`A shared page answered ${response.status}.`);
  return (await response.json()) as T;
}

export const loadPublicCard = cache((slug: string) =>
  /^[a-z0-9-]{1,48}$/.test(slug)
    ? loadPublic<PublicCard>(`/cards/${slug}`)
    : null,
);
