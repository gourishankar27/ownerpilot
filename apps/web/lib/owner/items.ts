import type {
  Customer,
  Job,
  JobStage,
  PricedProduct,
} from "@ownerpilot/contracts";

import type { WorkItem } from "@/components/owner/work-list";
import { shortDate } from "@/lib/owner/dates";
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
      job.result
        ? `Finished, you made ${money(job.result.profit.profitCents)}`
        : stageText[job.stage],
      job.customerName && `for ${job.customerName}`,
    ]
      .filter(Boolean)
      .join(", "),
    amount: money(job.priceCents),
    sample: job.isSample,
  };
}

/** What to do first: late money, then money to ask for, then the newest work. */
export function urgency(job: Job) {
  if (job.owed?.daysLate) return 1000 + job.owed.daysLate;
  if (job.invoice && !job.invoice.sentAt && job.owed) return 4;
  if (job.owed?.kind === "job") return 4;
  if (job.owed?.kind === "deposit") return 3;
  if (job.stage === "priced") return 2;
  return job.owed ? 0 : 1;
}

/** Late money first, then by due date. Deposits come before later invoices. */
export function byDue(a: Job, b: Job) {
  return (a.owed?.dueOn ?? "").localeCompare(b.owed?.dueOn ?? "");
}

export function owedText({ owed, invoice }: Job) {
  if (!owed) return "";
  if (owed.kind === "deposit") return "Deposit to book";
  if (owed.kind === "job") return "Finished, no invoice yet";
  if (owed.daysLate)
    return `${owed.daysLate} ${owed.daysLate === 1 ? "day" : "days"} late`;
  const due = `Due ${shortDate(owed.dueOn!)}`;
  return invoice?.sentAt ? due : `${due}, not sent yet`;
}

/** What an hour really made over all finished jobs, or null without any. */
export function realHourly(jobs: Job[]) {
  const done = jobs.flatMap((job) =>
    job.result && job.result.minutes > 0 && !job.isSample
      ? [job.result.profit]
      : [],
  );
  if (!done.length) return null;
  const sum = (key: "profitCents" | "minutes") =>
    done.reduce((total, profit) => total + profit[key], 0);
  return {
    hourlyCents: Math.round((sum("profitCents") * 60) / sum("minutes")),
    jobs: done.length,
  };
}

export function productItem(product: PricedProduct): WorkItem {
  return {
    href: `/products/${product.id}`,
    title: product.name,
    detail: product.profit
      ? `${product.sold} sold, you made ${money(product.profit.profitCents)}`
      : "Price for each one",
    amount: money(product.priceCents),
    sample: product.isSample,
  };
}

export function customerItem(customer: Customer): WorkItem {
  const jobs = `${customer.jobs} ${customer.jobs === 1 ? "job" : "jobs"}`;
  return {
    href: `/customers/${customer.id}`,
    title: customer.name,
    detail: customer.owedCents
      ? `${jobs}, owes you ${money(customer.owedCents)}`
      : customer.jobs
        ? jobs
        : "No jobs yet",
  };
}
