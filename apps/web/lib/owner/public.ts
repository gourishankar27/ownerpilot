import { cache } from "react";

import type { PublicCard, PublicReview } from "@ownerpilot/contracts";

import { serverApi } from "@/lib/server-api";
import { getSession } from "@/lib/session";

/** Who is looking: an account, or anyone else. */
export async function visitorId() {
  return (await getSession())?.user.id ?? "visitor";
}

/** Reads something anyone with the link may see. Null when it is not shared. */
async function loadPublic<T>(path: string, id = "visitor"): Promise<T | null> {
  const response = await serverApi({ id })(`/api/work/public${path}`);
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

export const isToken = (token: string) => /^[A-Za-z0-9_-]{24}$/.test(token);

export const loadPublicReview = async (token: string) =>
  isToken(token)
    ? loadPublic<PublicReview>(`/reviews/${token}`, await visitorId())
    : null;
