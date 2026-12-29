import { cache } from "react";
import { redirect } from "next/navigation";

import type { Profile } from "@ownerpilot/contracts";

import { serverApi } from "@/lib/server-api";
import { requireUser } from "@/lib/session";

/** Reads one thing from the work API for the signed-in person. */
export async function loadWork<T>(path: string): Promise<T | null> {
  const user = await requireUser();
  const response = await serverApi(user)(`/api/work${path}`);
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`/api/work${path} answered ${response.status}.`);
  }
  return (await response.json()) as T;
}

export const loadProfile = cache(() => loadWork<Profile>("/profile"));

/** The signed-in person's profile. Sends new people to the setup questions. */
export async function requireProfile() {
  const profile = await loadProfile();
  if (!profile) redirect("/start");
  return profile;
}
