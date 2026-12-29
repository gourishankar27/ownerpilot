import Link from "next/link";
import { ChevronRight } from "lucide-react";

import type {
  Job,
  Nudge,
  Outlook,
  PricedProduct,
  Review,
} from "@ownerpilot/contracts";

import { OwnerNav } from "@/components/owner/nav";
import { NextStep } from "@/components/owner/next-step";
import { NudgeCard } from "@/components/owner/nudges";
import { SampleButton } from "@/components/owner/sample-button";
import { SlowCard } from "@/components/owner/outlook";
import { Screen, Tip } from "@/components/owner/screen";
import { WeekCard } from "@/components/owner/summary";
import { WorkList } from "@/components/owner/work-list";
import { OwedCard } from "@/components/owner/owed";
import { todayIn } from "@/lib/owner/dates";
import { jobItem, productItem, urgency } from "@/lib/owner/items";
import {
  loadList,
  loadSummary,
  loadWork,
  requireProfile,
} from "@/lib/owner/server";

export default async function HomePage() {
  const profile = await requireProfile();
  const selling = profile.sells === "products";
  const week = await loadSummary("week", todayIn(profile.timeZone));
  const news = (await loadList<Review>("/reviews")).filter(
    (review) => review.stars !== null && review.shown === null,
  );
  const jobs = selling
    ? []
    : (await loadList<Job>("/jobs")).filter(
        (job) => job.owed || (job.stage !== "done" && job.stage !== "lost"),
      );
  const plans = !profile.locked.includes("planner");
  const outlook = plans ? await loadWork<Outlook>("/outlook") : null;
  const nudges = selling || !plans ? [] : await loadList<Nudge>("/nudges");
  const next = [...jobs].sort((a, b) => urgency(b) - urgency(a))[0];
  const items = selling
    ? (await loadList<PricedProduct>("/products")).map(productItem)
    : jobs.map(jobItem);
  const thing = selling ? "product" : "job";
  return (
    <Screen
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      title="Hi there! Here’s what’s next."
      trade={profile.trade}
    >
      {next ? <NextStep job={next} showTitle /> : null}
      {news.length ? (
        <Link
          className="op-row rounded-[22px] bg-[var(--op-accent)] p-[18px]"
          href={`/jobs/${news[0].jobId}/review`}
        >
          <span className="min-w-0">
            <span className="op-num block text-xl">You got a new review</span>
            <span className="block break-words">
              {news[0].name} wrote about {news[0].jobTitle}.
            </span>
          </span>
          <ChevronRight aria-hidden="true" className="flex-none" size={20} />
        </Link>
      ) : null}
      <OwedCard jobs={jobs} />
      {outlook ? <SlowCard outlook={outlook} /> : null}
      <WeekCard week={week} />
      <NudgeCard nudges={nudges} />
      <section className="op-card flex flex-col gap-3">
        {items.length ? null : (
          <p className="font-bold text-[var(--op-dark)]">Start here</p>
        )}
        <h2 className="op-num text-[26px] leading-[1.1]">Price a {thing}</h2>
        <p>
          {selling
            ? "Find a selling price that covers fees and pays you."
            : "A customer asked what you charge? Work it out in a minute."}
        </p>
        <Link
          className={`op-button ${jobs.length ? "op-button-plain" : ""}`}
          href={selling ? "/products/new" : "/jobs/new"}
        >
          Price a new {thing}
        </Link>
        {items.length ? null : <SampleButton profile={profile} />}
        {selling ? null : (
          <Link className="op-link self-start" href="/jobs/check">
            They named a price? Check if it is worth it
          </Link>
        )}
      </section>
      {items.length ? (
        <section className="flex flex-col gap-2">
          <div className="op-row px-1">
            <h2 className="op-num text-xl">
              Your {selling ? "products" : "open jobs"}
            </h2>
            <Link className="op-link" href={selling ? "/products" : "/jobs"}>
              See all
            </Link>
          </div>
          <WorkList items={items.slice(0, 4)} />
        </section>
      ) : (
        <Tip>
          OwnerPilot helps you know what to charge, and what you really made.
        </Tip>
      )}
    </Screen>
  );
}
