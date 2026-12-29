import Link from "next/link";

import type { Job, PricedProduct } from "@ownerpilot/contracts";

import { OwnerNav } from "@/components/owner/nav";
import { SampleButton } from "@/components/owner/sample-button";
import { Screen, Tip } from "@/components/owner/screen";
import { WorkList } from "@/components/owner/work-list";
import { jobItem, productItem } from "@/lib/owner/items";
import { loadList, requireProfile } from "@/lib/owner/server";

export default async function HomePage() {
  const profile = await requireProfile();
  const selling = profile.sells === "products";
  const items = selling
    ? (await loadList<PricedProduct>("/products")).map(productItem)
    : (await loadList<Job>("/jobs"))
        .filter((job) => job.stage !== "done")
        .map(jobItem);
  const thing = selling ? "product" : "job";
  return (
    <Screen
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      title="Hi there! Here’s what’s next."
      trade={profile.trade}
    >
      <section className="op-card flex flex-col gap-3">
        <p className="font-bold text-[var(--op-dark)]">
          {items.length ? "Do this next" : "Start here"}
        </p>
        <h2 className="op-num text-[26px] leading-[1.1]">Price a {thing}</h2>
        <p>
          {selling
            ? "Find a selling price that covers fees and pays you."
            : "A customer asked what you charge? Work it out in a minute."}
        </p>
        <Link
          className="op-button"
          href={selling ? "/products/new" : "/jobs/new"}
        >
          Price a new {thing}
        </Link>
        {items.length ? null : <SampleButton profile={profile} />}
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
