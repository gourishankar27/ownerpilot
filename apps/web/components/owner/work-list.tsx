import Link from "next/link";
import { ChevronRight } from "lucide-react";

export type WorkItem = {
  href: string;
  title: string;
  detail: string;
  amount?: string;
  sample?: boolean;
};

export function SampleTag() {
  return (
    <span className="rounded-full bg-[var(--op-accent)] px-2 py-0.5 text-[13px] font-bold">
      Sample
    </span>
  );
}

export function WorkList({ items }: { items: WorkItem[] }) {
  return (
    <ul className="op-card py-1">
      {items.map((item) => (
        <li key={item.href} className="op-line last:border-0">
          <Link className="op-row min-h-[70px] py-2" href={item.href}>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-x-2 font-bold">
                <span className="min-w-0 break-words">{item.title}</span>
                {item.sample ? <SampleTag /> : null}
              </span>
              <span className="op-quiet block text-[15px]">{item.detail}</span>
            </span>
            <span className="flex flex-none items-center gap-1">
              <span className="op-num text-xl">{item.amount}</span>
              <ChevronRight aria-hidden="true" size={20} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
