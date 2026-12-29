import Link from "next/link";

import type { Job } from "@ownerpilot/contracts";

import { ActionButton } from "@/components/owner/action-button";
import { shortDate } from "@/lib/owner/dates";

/** The one thing to do next for a job, with the button that does it. */
export function NextStep({
  job,
  showTitle = false,
}: {
  job: Job;
  showTitle?: boolean;
}) {
  const page = `/jobs/${job.id}`;
  const who = job.customerName || "your customer";
  const step = {
    priced: {
      label: "Do this next",
      title: "Send a quote",
      why: `You have a price. Now show ${who} what they get.`,
      button: (
        <Link className="op-button" href={`${page}/quote`}>
          {job.quote ? "Open the quote" : "Make the quote"}
        </Link>
      ),
    },
    quoted: {
      label: `Waiting for ${who}`,
      title: "Did they say yes?",
      why: job.quote
        ? `The quote is good until ${shortDate(job.quote.validUntil)}.`
        : "",
      button: (
        <ActionButton
          body={{ stage: "working" }}
          next={showTitle ? page : undefined}
          path={`${page}/stage`}
        >
          They said yes
        </ActionButton>
      ),
    },
    working: job.invoice
      ? {
          label: job.invoice.sentAt ? "Invoice sent" : "Do this next",
          title: job.invoice.sentAt
            ? `Due ${shortDate(job.invoice.dueOn)}`
            : "Send the invoice",
          why: job.invoice.sentAt
            ? `${who === "your customer" ? "Your customer" : who} has your invoice.`
            : "It is ready to share.",
          button: (
            <Link className="op-button" href={`${page}/invoice`}>
              Open the invoice
            </Link>
          ),
        }
      : {
          label: "In progress",
          title: "Ready to get paid?",
          why: "One tap turns this job into an invoice.",
          button: (
            <ActionButton next={`${page}/invoice`} path={`${page}/invoice`}>
              Turn into an invoice
            </ActionButton>
          ),
        },
    done: null,
    lost: {
      label: "Not going ahead",
      title: "They said no",
      why: "It happens. If they come back, open the job again.",
      button: (
        <ActionButton
          body={{ stage: "quoted" }}
          look="plain"
          path={`${page}/stage`}
        >
          Open it again
        </ActionButton>
      ),
    },
  }[job.stage];
  if (!step) return null;
  return (
    <section className="op-card flex flex-col gap-3">
      <p className="font-bold text-[var(--op-dark)]">{step.label}</p>
      <h2 className="op-num text-[26px] leading-[1.1]">
        {showTitle ? job.title : step.title}
      </h2>
      <p>
        {showTitle ? `${step.title}. ${step.why}`.replace("?.", "?") : step.why}
      </p>
      {step.button}
      {job.stage === "quoted" && !showTitle ? (
        <ActionButton
          body={{ stage: "lost" }}
          look="link"
          path={`${page}/stage`}
        >
          They said no
        </ActionButton>
      ) : null}
    </section>
  );
}
