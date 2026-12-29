import type { Service } from "@ownerpilot/contracts";

import { money } from "@/lib/owner/money";

export const serviceKinds: { kind: Service["kind"]; label: string }[] = [
  { kind: "fixed", label: "Set price" },
  { kind: "from", label: "Starts at" },
  { kind: "hour", label: "For each hour" },
  { kind: "ask", label: "Ask me" },
];

export function servicePrice({ kind, priceCents }: Service) {
  if (kind === "ask") return "Ask me";
  if (kind === "from") return `From ${money(priceCents)}`;
  return kind === "hour" ? `${money(priceCents)} an hour` : money(priceCents);
}
