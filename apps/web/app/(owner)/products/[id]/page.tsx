import Link from "next/link";

import {
  feeCents,
  hourlyAt,
  priceToKeep,
  sumCents,
} from "@ownerpilot/contracts";

import { DeleteButton } from "@/components/owner/delete-button";
import { OwnerNav } from "@/components/owner/nav";
import { Screen } from "@/components/owner/screen";
import { StepTracker } from "@/components/owner/step-tracker";
import { SampleTag } from "@/components/owner/work-list";
import { money } from "@/lib/owner/money";
import { requireProduct, requireProfile } from "@/lib/owner/server";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const product = await requireProduct((await params).id);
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
      <StepTracker at="price" sells="products" />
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
