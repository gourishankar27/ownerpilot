import type { Job, JobStage, PricedProduct } from "@ownerpilot/contracts";

import type { WorkItem } from "@/components/owner/work-list";
import { money } from "@/lib/owner/money";

export const stageText: Record<JobStage, string> = {
  priced: "Priced",
  quoted: "Quote sent",
  working: "In progress",
  done: "Finished",
  lost: "Not going ahead",
};

export function jobItem(job: Job): WorkItem {
  return {
    href: `/jobs/${job.id}`,
    title: job.title,
    detail: [
      stageText[job.stage],
      job.customerName && `for ${job.customerName}`,
    ]
      .filter(Boolean)
      .join(", "),
    amount: money(job.priceCents),
    sample: job.isSample,
  };
}

export function productItem(product: PricedProduct): WorkItem {
  return {
    href: `/products/${product.id}`,
    title: product.name,
    detail: "Price for each one",
    amount: money(product.priceCents),
    sample: product.isSample,
  };
}
