"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  suggestJobPrice,
  suggestProductPrice,
  sumCents,
  type Job,
  type JobInput,
  type PricedProduct,
  type ProductInput,
  type Profile,
} from "@ownerpilot/contracts";

import { Problem } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";
import { marketplaces, starters } from "@/lib/owner/starters";

/** Adds a ready-made job or product, marked as a sample, to look around in. */
export function SampleButton({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const selling = profile.sells === "products";

  async function add() {
    const { sample } = starters[profile.trade];
    const costs = sample.costs.map(([label, cents]) => ({ label, cents }));
    const shared = {
      costs,
      minutes: sample.minutes,
      hourlyCents: profile.hourlyCents,
      isSample: true,
    };
    const math = { ...shared, costs: sumCents(costs) };
    setBusy(true);
    setProblem(null);
    try {
      if (selling) {
        const { key, feeBps, feeFixedCents } = marketplaces[0];
        const body: ProductInput = {
          ...shared,
          name: sample.title,
          marketplace: key,
          feeBps,
          feeFixedCents,
          priceCents: suggestProductPrice({ ...math, feeBps, feeFixedCents })
            .price,
        };
        const product = await saveWork<PricedProduct>("/products", body);
        router.push(`/products/${product.id}`);
      } else {
        const body: JobInput = {
          ...shared,
          title: sample.title,
          customerName: sample.customer,
          priceCents: suggestJobPrice(math).price,
        };
        const job = await saveWork<Job>("/jobs", body);
        router.push(`/jobs/${job.id}`);
      }
      router.refresh();
    } catch (error) {
      setProblem(errorText(error));
      setBusy(false);
    }
  }

  return (
    <>
      <button
        className="op-button op-button-plain"
        disabled={busy}
        onClick={add}
        type="button"
      >
        {busy ? "Adding..." : `Try a sample ${selling ? "product" : "job"}`}
      </button>
      {problem ? <Problem>{problem}</Problem> : null}
    </>
  );
}
