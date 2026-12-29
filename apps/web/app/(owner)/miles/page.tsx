import Link from "next/link";

import type { Trip } from "@ownerpilot/contracts";

import { OwnerNav } from "@/components/owner/nav";
import { Screen, Tip } from "@/components/owner/screen";
import { WorkList } from "@/components/owner/work-list";
import { shortDate, todayIn } from "@/lib/owner/dates";
import { milesText, sumTrips } from "@/lib/owner/miles";
import { money } from "@/lib/owner/money";
import { loadList, requireProfile } from "@/lib/owner/server";

export default async function MilesPage() {
  const profile = await requireProfile();
  const trips = await loadList<Trip>("/trips");
  const thisYear = todayIn(profile.timeZone).slice(0, 4);
  const years = [
    ...new Set([thisYear, ...trips.map((trip) => trip.drivenOn.slice(0, 4))]),
  ];
  return (
    <Screen
      back={profile.sells === "products" ? "/more" : "/jobs"}
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      text="Driving for work can lower your taxes. Keep track here."
      title="Miles you drove"
      trade={profile.trade}
    >
      {years.map((year) => {
        const drives = trips.filter((trip) => trip.drivenOn.startsWith(year));
        const total = sumTrips(drives);
        return (
          <section key={year} aria-label={year} className="flex flex-col gap-2">
            <div className="op-card flex flex-col items-center gap-1 text-center">
              <h2 className="font-bold">{year}</h2>
              <p className="op-num text-[44px] leading-none text-[var(--op-dark)]">
                {milesText(total.tenths)}
              </p>
              {total.cents ? (
                <p>
                  Worth about <b>{money(total.cents)}</b> off the income you pay
                  tax on
                </p>
              ) : null}
            </div>
            {year === thisYear ? (
              <Link className="op-button mb-1.5" href="/miles/new">
                Add a drive
              </Link>
            ) : null}
            {drives.length ? (
              <WorkList
                items={drives.map((trip) => ({
                  href: `/miles/${trip.id}`,
                  title: trip.label || trip.jobTitle || "Drive for work",
                  detail: [
                    shortDate(trip.drivenOn),
                    trip.label && trip.jobTitle,
                  ]
                    .filter(Boolean)
                    .join(", "),
                  amount: `${(trip.tenths / 10).toLocaleString("en-US")} mi`,
                }))}
              />
            ) : null}
          </section>
        );
      })}
      <Tip>
        <b className="block">Good to know</b>
        We use the IRS rate for the day you drove. It stands for gas, repairs
        and insurance together, so count miles or those bills, not both. Going
        from home to a regular workplace does not count. A tax pro can tell you
        what is best for you.
      </Tip>
    </Screen>
  );
}
