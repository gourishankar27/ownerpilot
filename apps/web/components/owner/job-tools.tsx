import Link from "next/link";
import { Car, Copy, Users } from "lucide-react";

const tools = [
  { href: "/customers", label: "Customers", Icon: Users },
  { href: "/templates", label: "Ready-made", Icon: Copy },
  { href: "/miles", label: "Miles", Icon: Car },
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
          className="op-card flex min-h-[70px] flex-col items-center justify-center gap-1 px-1 py-2.5 text-center text-[15px] font-bold text-[var(--op-dark)]"
          href={href}
        >
          <Icon aria-hidden="true" size={22} strokeWidth={2.4} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
