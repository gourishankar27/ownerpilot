import type { Metadata } from "next";

import { Setup } from "@/components/owner/setup";
import { loadProfile } from "@/lib/owner/server";

export const metadata: Metadata = { title: "Set up | OwnerPilot" };

export default async function StartPage() {
  return <Setup profile={await loadProfile()} />;
}
