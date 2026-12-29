import Link from "next/link";

import type { PricedProduct } from "@ownerpilot/contracts";

import { OwnerNav } from "@/components/owner/nav";
import { SampleButton } from "@/components/owner/sample-button";
import { Screen } from "@/components/owner/screen";
import { WorkList } from "@/components/owner/work-list";
import { productItem } from "@/lib/owner/items";
import { loadList, requireProfile } from "@/lib/owner/server";

export default async function ProductsPage() {
  const profile = await requireProfile();
  const products = await loadList<PricedProduct>("/products");
  return (
    <Screen
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      text={
        products.length ? undefined : "Every product you price is kept here."
      }
      title="Your products"
      trade={profile.trade}
    >
      {products.length ? <WorkList items={products.map(productItem)} /> : null}
      <Link className="op-button" href="/products/new">
        Price a new product
      </Link>
      {products.length ? null : <SampleButton profile={profile} />}
    </Screen>
  );
}
