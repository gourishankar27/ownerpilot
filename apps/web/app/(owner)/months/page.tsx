import Link from "next/link";

import type { Nudge, Outlook } from "@ownerpilot/contracts";

import { OwnerNav } from "@/components/owner/nav";
import {
  BusiestMonth,
  MonthsAhead,
  slowNews,
} from "@/components/owner/outlook";
import { Screen, Tip } from "@/components/owner/screen";
import { loadList, loadWork, requirePart } from "@/lib/owner/server";

/** How much is known so far, while a year is not full yet. */
function Waiting({ outlook, selling }: { outlook: Outlook; selling: boolean }) {
  const { monthsKnown, forAlerts, forPlanner } = outlook;
  const full = monthsKnown >= forPlanner;
  return (
    <section aria-label="What it needs" className="op-card flex flex-col gap-3">
      <h2 className="op-num text-xl">
        {full ? "Nothing to compare yet" : "It learns from your past work"}
      </h2>
      <p>
        {full
          ? "Last year shows nothing left after costs, so there are no busy or slow months to point out."
          : "After a full year you see your busy and slow months here, before they come."}
      </p>
      {full ? null : (
        <>
          <div
            aria-hidden="true"
            className="h-5 overflow-hidden rounded-full bg-[var(--op-tint)]"
          >
            <div
              className="h-full rounded-full bg-[var(--op-main)]"
              style={{ width: `${(monthsKnown / forPlanner) * 100}%` }}
            />
          </div>
          <p>
            <b>
              {monthsKnown} of {forPlanner} months so far.
            </b>{" "}
            {monthsKnown < forAlerts
              ? `After ${forAlerts}, we warn you when a month looks slow.`
              : "We already warn you when a month looks slow."}
          </p>
          <p>
            {selling
              ? "No need to wait: open a product and add earlier sales with their real days."
              : "No need to wait: add jobs you did before, with your best guess of the numbers."}
          </p>
        </>
      )}
      <Link className="op-button" href={selling ? "/products" : "/jobs/past"}>
        {selling ? "Open my products" : "Add a job you did before"}
      </Link>
    </section>
  );
}

export default async function PlannerPage() {
  const profile = await requirePart("planner");
  const selling = profile.sells === "products";
  const [outlook, nudges] = await Promise.all([
    loadWork<Outlook>("/outlook"),
    selling ? [] : loadList<Nudge>("/nudges"),
  ]);
  if (!outlook) throw new Error("The planner did not load.");
  const news = slowNews(outlook);
  return (
    <Screen
      back="/home"
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      text="So busy and slow months are not a surprise."
      title="Your months ahead"
      trade={profile.trade}
    >
      {news ? (
        <section
          aria-label="Slow month"
          className="op-card flex flex-col gap-3"
        >
          <h2 className="op-num text-xl">{news.title}</h2>
          <p>{news.text}</p>
          {nudges.length ? (
            <Link className="op-button" href="/nudges">
              Write to {nudges.length} past{" "}
              {nudges.length === 1 ? "customer" : "customers"}
            </Link>
          ) : null}
          <Link
            className={`op-button ${nudges.length ? "op-button-plain" : ""}`}
            href="/card"
          >
            Send out my page
          </Link>
        </section>
      ) : null}
      {outlook.ahead.length ? (
        <>
          <BusiestMonth ahead={outlook.ahead} selling={selling} />
          <MonthsAhead ahead={outlook.ahead} />
          <Tip>
            This is what happened before, not a promise. It is before taxes, and
            samples are not counted.
          </Tip>
        </>
      ) : (
        <Waiting outlook={outlook} selling={selling} />
      )}
    </Screen>
  );
}
