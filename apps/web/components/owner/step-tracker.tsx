import {
  Briefcase,
  Check,
  DollarSign,
  FileText,
  ShoppingBag,
  Tag,
} from "lucide-react";

import type { Profile } from "@ownerpilot/contracts";

const steps = {
  jobs: [
    { key: "price", label: "Price", Icon: Tag },
    { key: "quote", label: "Quote", Icon: FileText },
    { key: "work", label: "Work", Icon: Briefcase },
    { key: "profit", label: "Profit", Icon: DollarSign },
  ],
  products: [
    { key: "price", label: "Price", Icon: Tag },
    { key: "sell", label: "Sell", Icon: ShoppingBag },
    { key: "profit", label: "Profit", Icon: DollarSign },
  ],
};

export type StepKey = "price" | "quote" | "work" | "sell" | "profit";

/** Where this job or product is: done steps get a check mark. */
export function StepTracker({
  sells,
  at,
}: {
  sells: Profile["sells"];
  at: StepKey;
}) {
  const list = steps[sells];
  const current = list.findIndex((step) => step.key === at);
  return (
    <ol aria-label="Steps" className="op-card flex px-2.5 py-3">
      {list.map(({ key, label, Icon }, index) => (
        <li
          key={key}
          aria-current={index === current ? "step" : undefined}
          className={`flex flex-1 flex-col items-center gap-1 text-[13px] font-bold ${
            index > current ? "text-[#55585f]" : ""
          }`}
        >
          <span
            className={`grid size-8 place-items-center rounded-full ${
              index === current
                ? "bg-[var(--op-main)] text-white"
                : index < current
                  ? "bg-[var(--op-accent)]"
                  : "bg-[var(--op-tint)]"
            }`}
          >
            {index < current ? (
              <Check aria-hidden="true" size={18} strokeWidth={2.8} />
            ) : (
              <Icon aria-hidden="true" size={18} strokeWidth={2.4} />
            )}
          </span>
          {label}
          {index < current ? <span className="sr-only"> done</span> : null}
        </li>
      ))}
    </ol>
  );
}
