import type { Tax, TaxYear } from "@ownerpilot/contracts";

import { ActionButton } from "@/components/owner/action-button";
import { OwnerNav } from "@/components/owner/nav";
import { MoneyRows } from "@/components/owner/result-card";
import { Screen, Tip } from "@/components/owner/screen";
import { KeepForm, PercentPicker } from "@/components/owner/tax-forms";
import { shortDate } from "@/lib/owner/dates";
import { money } from "@/lib/owner/money";
import { loadWork, requireProfile } from "@/lib/owner/server";

function YearCard({ year, percent }: { year: TaxYear; percent: number }) {
  const { savedCents, suggestedCents, toSaveCents, waitingCents } = year;
  const set = savedCents > 0 && !toSaveCents;
  return (
    <section
      aria-label={`Tax for ${year.year}`}
      className="op-card flex flex-col gap-3"
    >
      <div className="flex flex-col items-center gap-1 text-center">
        <h2 className="font-bold">
          {set
            ? `You kept enough for ${year.year} so far`
            : `Put aside for ${year.year}`}
        </h2>
        <p className="op-num text-[56px] leading-none text-[var(--op-dark)]">
          {money(set ? savedCents : toSaveCents)}
        </p>
      </div>
      <MoneyRows
        rows={[
          [`You made in ${year.year}`, money(year.profitCents)],
          [`${percent}% of it for tax`, money(suggestedCents)],
          ...(savedCents
            ? ([["Already put aside", money(-savedCents)]] as [
                string,
                string,
              ][])
            : []),
          ...(waitingCents
            ? ([["Can wait until customers pay", money(-waitingCents)]] as [
                string,
                string,
              ][])
            : []),
        ]}
      />
      {suggestedCents || savedCents ? (
        <KeepForm key={toSaveCents} cents={toSaveCents} year={year.year} />
      ) : (
        <p>Nothing to keep yet. When you make money, the amount shows here.</p>
      )}
      {year.savings.length ? (
        <ul aria-label={`What you put aside for ${year.year}`}>
          {year.savings.map((saving) => (
            <li key={saving.id} className="op-row op-line last:border-0">
              <span>
                <b>{money(saving.cents)}</b> on {shortDate(saving.savedOn)}
              </span>
              <ActionButton
                label={`Remove the ${money(saving.cents)} you put aside`}
                look="link"
                method="DELETE"
                path={`/tax/savings/${saving.id}`}
              >
                Remove
              </ActionButton>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default async function TaxPage() {
  const profile = await requireProfile();
  const tax = await loadWork<Tax>("/tax");
  if (!tax) throw new Error("The tax page did not load.");
  return (
    <Screen
      back="/home"
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      text="So the bill is not a surprise."
      title="Keep some for tax"
      trade={profile.trade}
    >
      {tax.years.map((year) => (
        <YearCard key={year.year} percent={tax.percent} year={year} />
      ))}
      <PercentPicker percent={tax.percent} />
      <Tip>
        <b className="block">Good to know</b>
        This is a suggestion, not tax advice. OwnerPilot does not hold the
        money, so move it to your own savings. The IRS often wants tax in four
        parts during the year. A tax pro can tell you how much and when.
      </Tip>
    </Screen>
  );
}
