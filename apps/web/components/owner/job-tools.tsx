import Link from "next/link";
import { Copy, Users } from "lucide-react";

const tools = [
  { href: "/customers", label: "Customers", Icon: Users },
  { href: "/templates", label: "Ready-made", Icon: Copy },
];

/** Shortcuts at the top of the jobs screen. */
export function JobTools() {
  return (
    <nav
      aria-label="For your jobs"
      className="grid auto-cols-fr grid-flow-col gap-2.5"
    >
      {tools.map(({ href, label, Icon }) => (
        <Link
          key={href}
          className="op-card flex min-h-[54px] items-center justify-center gap-2.5 px-2 py-2 text-center font-bold text-[var(--op-dark)]"
          href={href}
        >
          <Icon aria-hidden="true" size={22} strokeWidth={2.4} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
