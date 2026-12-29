import Link from "next/link";

import type { Job } from "@ownerpilot/contracts";

import { ActionButton } from "@/components/owner/action-button";
import { shortDate } from "@/lib/owner/dates";
import { owedText } from "@/lib/owner/items";
import { money } from "@/lib/owner/money";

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
  const { owed } = job;
  const paidButton = owed ? (
    <ActionButton
      body={{ cents: owed.cents }}
      path={`${page}/payments`}
      look={owed.daysLate ? "plain" : "main"}
    >
      They paid {money(owed.cents)}
    </ActionButton>
  ) : null;
  const partLink = (
    <Link className="op-link self-start" href={`${page}/payment`}>
      They paid part of it
    </Link>
  );
  const remindLink = (look: string, text: string) => (
    <Link className={look} href={`${page}/remind`}>
      {text}
    </Link>
  );
  const invoiceStep = () => {
    if (!owed)
      return {
        label: "Paid in full",
        title: "Nice, you got paid!",
        why: `${money(job.paidCents)} received. Now see what you really made.`,
        button: (
          <Link className="op-button" href={`${page}/finish`}>
            Finish this job
          </Link>
        ),
      };
    if (!job.invoice?.sentAt)
      return {
        label: "Do this next",
        title: "Send the invoice",
        why: "It is ready to share.",
        button: (
          <>
            <Link className="op-button" href={`${page}/invoice`}>
              Open the invoice
            </Link>
            {showTitle ? null : (
              <Link className="op-link self-start" href={`${page}/payment`}>
                They paid already
              </Link>
            )}
          </>
        ),
      };
    if (owed.daysLate)
      return {
        label: owedText(job),
        title: `${money(owed.cents)} is late`,
        why: "A short, friendly message often does it.",
        button: (
          <>
            {remindLink("op-button", "Send a reminder")}
            {paidButton}
            {partLink}
          </>
        ),
      };
    return {
      label: "Invoice sent",
      title: `${money(owed.cents)} due ${shortDate(job.invoice.dueOn)}`,
      why: "Did the money arrive? Mark it here.",
      button: (
        <>
          {paidButton}
          <span className="flex flex-wrap gap-x-6">
            {partLink}
            {remindLink("op-link", "Send a reminder")}
          </span>
        </>
      ),
    };
  };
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
      ? invoiceStep()
      : owed
        ? {
            label: "They said yes",
            title: `Collect the ${money(owed.cents)} deposit`,
            why: "Once it is paid, the day is booked.",
            button: (
              <>
                {paidButton}
                <span className="flex flex-wrap gap-x-6">
                  {partLink}
                  {remindLink("op-link", "Ask for it")}
                </span>
                {showTitle ? null : (
                  <ActionButton
                    look="link"
                    next={`${page}/invoice`}
                    path={`${page}/invoice`}
                  >
                    Skip to the invoice
                  </ActionButton>
                )}
              </>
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
    done: !owed
      ? null
      : job.invoice
        ? invoiceStep()
        : {
            label: "Finished, not paid yet",
            title: `You are owed ${money(owed.cents)}`,
            why: "Did the money arrive? Mark it here.",
            button: (
              <>
                {paidButton}
                <span className="flex flex-wrap gap-x-6">
                  {partLink}
                  {remindLink("op-link", "Ask for it")}
                </span>
                {showTitle ? null : (
                  <ActionButton
                    look="link"
                    next={`${page}/invoice`}
                    path={`${page}/invoice`}
                  >
                    Make an invoice
                  </ActionButton>
                )}
              </>
            ),
          },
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
