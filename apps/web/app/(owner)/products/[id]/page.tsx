import Link from "next/link";

import {
  feeCents,
  hourlyAt,
  priceToKeep,
  sumCents,
  type Sale,
} from "@ownerpilot/contracts";

import { ActionButton } from "@/components/owner/action-button";
import { DeleteButton } from "@/components/owner/delete-button";
import { OwnerNav } from "@/components/owner/nav";
import { MoneyRows, ResultCard } from "@/components/owner/result-card";
import { Screen } from "@/components/owner/screen";
import { StepTracker } from "@/components/owner/step-tracker";
import { SampleTag } from "@/components/owner/work-list";
import { shortDate } from "@/lib/owner/dates";
import { money } from "@/lib/owner/money";
import { loadList, requireProduct, requireProfile } from "@/lib/owner/server";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const product = await requireProduct((await params).id);
  const sales = await loadList<Sale>(`/products/${product.id}/sales`);
  const costs = sumCents(product.costs);
  const fee = feeCents(product.priceCents, product);
  const hourly = hourlyAt(product.priceCents, {
    costs,
    minutes: product.minutes,
    fee,
  });
  return (
    <Screen
      back="/products"
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      title={product.name}
      trade={profile.trade}
    >
      <StepTracker at={product.profit ? "profit" : "sell"} sells="products" />
      {product.profit ? (
        <>
          <ResultCard
            goalCents={product.hourlyCents}
            profit={product.profit}
            title="You really made"
          />
          <section className="op-card flex flex-col gap-2">
            <MoneyRows
              rows={[
                ["Sold", String(product.sold)],
                ["Customers paid", money(product.profit.incomeCents)],
                ["Marketplace fees", money(-product.profit.feeCents)],
                ["Costs, shipping and ads", money(-product.profit.costCents)],
                ["Your time", `${+(product.profit.minutes / 60).toFixed(2)} h`],
              ]}
            />
            <p className="op-quiet text-[15px]">Before taxes.</p>
          </section>
        </>
      ) : null}
      <section className="op-card flex flex-col gap-3">
        <h2 className="op-num text-[26px] leading-[1.1]">
          {sales.length ? "Sold more?" : "Did you sell some?"}
        </h2>
        <p>Add them to see what you make after fees, shipping and ads.</p>
        <Link className="op-button" href={`/products/${product.id}/sell`}>
          Add a sale
        </Link>
      </section>
      {sales.length ? (
        <section className="op-card flex flex-col gap-1">
          <h2 className="font-semibold">Your sales</h2>
          <ul>
            {sales.map((sale) => (
              <li key={sale.id} className="op-row op-line last:border-0">
                <span>
                  {sale.quantity} on {shortDate(sale.soldOn)}, made{" "}
                  <b>{money(sale.profit.profitCents)}</b>
                </span>
                <ActionButton
                  label={`Remove the sale of ${sale.quantity} on ${shortDate(sale.soldOn)}`}
                  look="link"
                  method="DELETE"
                  path={`/products/${product.id}/sales/${sale.id}`}
                >
                  Remove
                </ActionButton>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="op-card flex flex-col gap-2">
        <div className="op-row">
          <h2 className="font-semibold">Your price for each one</h2>
          {product.isSample ? <SampleTag /> : null}
        </div>
        <p className="op-num text-[56px] leading-none">
          {money(product.priceCents)}
        </p>
        <dl className="flex flex-col gap-2 pt-2">
          {product.costs
            .filter((cost) => cost.cents > 0)
            .map((cost, index) => (
              <div key={index} className="op-row">
                <dt>{cost.label}</dt>
                <dd className="font-bold">{money(cost.cents)}</dd>
              </div>
            ))}
          {fee > 0 ? (
            <div className="op-row">
              <dt>Marketplace fee</dt>
              <dd className="font-bold">{money(fee)}</dd>
            </div>
          ) : null}
          <div className="op-row border-t-2 border-dotted border-[#cfd1d8] pt-2">
            <dt>You keep from each sale</dt>
            <dd className="font-bold">
              {money(product.priceCents - fee - costs)}
            </dd>
          </div>
        </dl>
        {hourly === null ? null : (
          <p>
            That is about <b>{money(Math.round(hourly / 100) * 100)}</b> an
            hour. Below {money(priceToKeep(costs, product))} you lose money.
          </p>
        )}
        <Link
          className="op-link self-start"
          href={`/products/${product.id}/price`}
        >
          Change the price
        </Link>
      </section>
      <DeleteButton
        next="/products"
        path={`/products/${product.id}`}
        what="product"
      />
    </Screen>
  );
}
