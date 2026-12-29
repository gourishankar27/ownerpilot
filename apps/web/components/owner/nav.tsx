"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  CircleHelp,
  HandCoins,
  House,
  MessageCircle,
  Package,
} from "lucide-react";

import type { Profile } from "@ownerpilot/contracts";

/** Screens that are reached from Home. */
const homeTools = ["/summary", "/tax", "/months", "/year"];

/** Screens that are reached from Jobs, or from More without jobs. */
const jobTools = ["/customers", "/templates", "/miles", "/nudges"];

type NavLink = { href: string; label: string; Icon: typeof House };

export function OwnerNav({ sells }: { sells: Profile["sells"] }) {
  const pathname = usePathname();
  const links: NavLink[] = [
    { href: "/home", label: "Home", Icon: House },
    ...(sells === "products"
      ? [{ href: "/products", label: "Products", Icon: Package }]
      : [
          { href: "/jobs", label: "Jobs", Icon: Briefcase },
          { href: "/owed", label: "Owed", Icon: HandCoins },
        ]),
    { href: "/ask", label: "Ask", Icon: MessageCircle },
    { href: "/more", label: "More", Icon: CircleHelp },
  ];
  return (
    <nav
      aria-label="Main"
      className="sticky bottom-0 z-10 flex gap-1 rounded-t-3xl bg-white px-2 pt-2 pb-[max(14px,env(safe-area-inset-bottom))]"
    >
      {links.map(({ href, label, Icon }) => {
        const current = [
          href,
          ...(href === "/home" ? homeTools : []),
          ...(href === "/more" ? ["/card", "/plan"] : []),
          ...(href === (sells === "products" ? "/more" : "/jobs")
            ? jobTools
            : []),
        ].some(
          (start) => pathname === start || pathname.startsWith(`${start}/`),
        );
        return (
          <Link
            key={href}
            aria-current={current ? "page" : undefined}
            className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-[18px] text-sm font-bold ${
              current
                ? "bg-[var(--op-tint)] text-[var(--op-dark)]"
                : "text-[#474a52]"
            }`}
            href={href}
          >
            <Icon aria-hidden="true" size={22} strokeWidth={2.4} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
