import { notFound } from "next/navigation";
import { Check } from "lucide-react";

import type { PaidPart, Plan } from "@ownerpilot/contracts";

import { OwnerNav } from "@/components/owner/nav";
import { PayButton, WaitForPlan } from "@/components/owner/plan-buttons";
import { Screen, Tip } from "@/components/owner/screen";
import { longDate } from "@/lib/owner/dates";
import { money } from "@/lib/owner/money";
import { loadWork, requireProfile } from "@/lib/owner/server";
import { inAndroidApp } from "@/lib/owner/shell";

const parts: Record<PaidPart, string> = {
  papers: "Quotes and invoices with your name on them",
  reminders: "Automatic reminders for late invoices",
  photos: "Receipts and before-and-after photos",
  tax: "What to keep for tax",
  planner: "Slow-month warnings, busy months and who could book again",
};

function Points({ points }: { points: string[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {points.map((point) => (
        <li key={point} className="flex gap-2.5">
          <Check
            aria-hidden="true"
            className="mt-0.5 flex-none text-[var(--op-main)]"
            size={20}
            strokeWidth={3}
          />
          {point}
        </li>
      ))}
    </ul>
  );
}

const dayOf = (time: string, timeZone: string) =>
  longDate(new Date(time).toLocaleDateString("en-CA", { timeZone }));

/** The plan someone pays for, and the way to change or end it. */
function PaidCard({
  plan,
  timeZone,
  inApp,
}: {
  plan: Plan;
  timeZone: string;
  inApp: boolean;
}) {
  const day = plan.until ? dayOf(plan.until, timeZone) : null;
  return (
    <section aria-label="Your plan" className="op-card flex flex-col gap-3">
      <h2 className="op-num text-[26px] leading-tight">
        {plan.cardFailed
          ? "Your payment did not go through"
          : "You have everything"}
      </h2>
      <p>
        {plan.cardFailed
          ? "Everything still works for now. Check your card, so it stays that way."
          : plan.ends
            ? `You canceled. Everything works until ${day}. After that you are on the free plan, and nothing you saved is deleted.`
            : `Your plan is paid by the ${plan.every}. It renews on ${day}.`}
      </p>
      <div className={inApp ? "op-only-browser" : undefined}>
        <PayButton
          look={plan.cardFailed ? "main" : "plain"}
          path="/plan/change"
        >
          {plan.cardFailed ? "Check my card" : "Change or cancel"}
        </PayButton>
      </div>
    </section>
  );
}

function FreeCard({ plan }: { plan: Plan }) {
  const { jobsAMonth, jobsAdded, questionsAMonth } = plan;
  return (
    <section aria-label="Your plan" className="op-card flex flex-col gap-3">
      <h2 className="op-num text-[26px] leading-tight">
        You are on the free plan
      </h2>
      {jobsAMonth ? (
        <p>
          <b>
            {Math.min(jobsAdded, jobsAMonth)} of {jobsAMonth}
          </b>{" "}
          new jobs or products added this month.
        </p>
      ) : null}
      <Points
        points={[
          jobsAMonth
            ? `${jobsAMonth} new jobs or products a month`
            : "As many jobs and products as you like",
          "Your price, your real profit and who owes you",
          "Your week, month and year, and your page to share",
          ...(questionsAMonth
            ? [`${questionsAMonth} questions to the helper a month`]
            : []),
        ]}
      />
    </section>
  );
}

/** Hidden inside the Android app: Google Play has its own rules for selling there. */
function Offer({ plan, inApp }: { plan: Plan; inApp: boolean }) {
  const month = plan.prices.find((price) => price.every === "month");
  const year = plan.prices.find((price) => price.every === "year");
  const saved = month && year ? month.cents * 12 - year.cents : 0;
  return (
    <section
      aria-label="The paid plan"
      className={`op-card flex flex-col gap-3 ${inApp ? "op-only-browser" : ""}`}
    >
      <h2 className="op-num text-[26px] leading-tight">Get everything</h2>
      <Points
        points={[
          ...(plan.jobsAMonth ? ["As many jobs and products as you like"] : []),
          ...plan.paidParts.map((part) => parts[part]),
          ...(plan.paidQuestionsAMonth
            ? [`${plan.paidQuestionsAMonth} questions to the helper a month`]
            : []),
        ]}
      />
      {month ? (
        <PayButton body={{ every: "month" }} path="/plan/buy">
          {money(month.cents)} a month
        </PayButton>
      ) : (
        <p>We could not load the prices. Please open this page again.</p>
      )}
      {year ? (
        <PayButton body={{ every: "year" }} look="plain" path="/plan/buy">
          {money(year.cents)} a year
        </PayButton>
      ) : null}
      {saved > 0 ? (
        <p className="text-center font-semibold">
          A year at once saves you {money(saved)}.
        </p>
      ) : null}
      <p className="op-quiet text-[15px]">
        It renews by itself until you cancel. Cancel here any time, and keep it
        until the paid time is over. You pay on a page of Stripe, our payment
        company. Tax may be added.
      </p>
    </section>
  );
}

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ for?: string; paid?: string }>;
}) {
  const profile = await requireProfile();
  if (!profile.hasPlans) notFound();
  const [plan, android, { for: wanted, paid }] = await Promise.all([
    loadWork<Plan>("/plan"),
    inAndroidApp(),
    searchParams,
  ]);
  if (!plan) notFound();
  const part = plan.paidParts.find((name) => name === wanted);
  return (
    <Screen
      back="/more"
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      title="Your plan"
      trade={profile.trade}
    >
      {part && !plan.paid ? (
        <p className="op-card">
          <b className="block">{parts[part]}</b>
          This is not in the free plan.
        </p>
      ) : null}
      {paid && !plan.paid ? <WaitForPlan /> : null}
      {plan.paid ? (
        <PaidCard inApp={android} plan={plan} timeZone={profile.timeZone} />
      ) : (
        <FreeCard plan={plan} />
      )}
      {plan.paid || paid ? null : <Offer inApp={android} plan={plan} />}
      <Tip>
        What you saved is always yours. On any plan you can open, share and
        delete it.
      </Tip>
    </Screen>
  );
}
