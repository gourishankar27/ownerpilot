import Link from "next/link";
import { notFound } from "next/navigation";

import type { YearCard } from "@ownerpilot/contracts";

import { OwnerNav } from "@/components/owner/nav";
import { Screen, Tip } from "@/components/owner/screen";
import { ShareYearCard } from "@/components/owner/share-year";
import { todayIn } from "@/lib/owner/dates";
import { loadWork, requireProfile } from "@/lib/owner/server";

export default async function YearCardPage({
  params,
}: {
  params: Promise<{ year: string }>;
}) {
  const profile = await requireProfile();
  const { year } = await params;
  if (!/^20\d\d$/.test(year) || year > todayIn(profile.timeZone).slice(0, 4))
    notFound();
  const card = await loadWork<YearCard>(`/year-card/${year}`);
  if (!card) notFound();
  const selling = profile.sells === "products";
  const any = card.jobs > 0 || card.sold > 0;
  return (
    <Screen
      back={`/summary/year${card.ready ? `/${year}-01-01` : ""}`}
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      text="A picture to post or send. It names no customers."
      title={`Your ${year} in work`}
      trade={profile.trade}
    >
      {card.ready && any ? (
        <>
          <ShareYearCard year={card.year} />
          <Tip>
            What you made stays off the picture unless you turn it on. Look at
            it once more before you share it.
          </Tip>
        </>
      ) : (
        <section className="op-card flex flex-col gap-3">
          <h2 className="op-num text-xl">
            {any ? "Ready in December" : `Nothing in ${year} yet`}
          </h2>
          <p>
            {any
              ? "Once most of the year is there, you get a picture of it to share: jobs, customers, hours and your busiest month."
              : selling
                ? "Add your sales with their real days, and the year fills up."
                : "Finish a job, or add ones you did before, and the year fills up."}
          </p>
          <Link
            className="op-button"
            href={selling ? "/products" : "/jobs/past"}
          >
            {selling ? "Open my products" : "Add a job you did before"}
          </Link>
        </section>
      )}
    </Screen>
  );
}
