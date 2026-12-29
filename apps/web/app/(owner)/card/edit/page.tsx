import type {
  Card,
  PricedProduct,
  Service,
  Template,
} from "@ownerpilot/contracts";

import { CardForm } from "@/components/owner/card-form";
import { loadList, loadWork, requireProfile } from "@/lib/owner/server";
import { trades } from "@/lib/owner/trades";

export default async function EditCardPage() {
  const profile = await requireProfile();
  const [card, templates, products] = await Promise.all([
    loadWork<Card>("/card"),
    loadList<Template>("/templates"),
    loadList<PricedProduct>("/products"),
  ]);
  const saved = [
    ...templates.map(({ title, priceCents }) => ({ title, priceCents })),
    ...products
      .filter((product) => !product.isSample)
      .map(({ name, priceCents }) => ({ title: name, priceCents })),
  ]
    .filter(({ priceCents }) => priceCents > 0)
    .map(({ title, priceCents }): Service => ({
      title: title.slice(0, 80),
      kind: "fixed",
      priceCents,
    }));
  return (
    <CardForm
      card={card}
      headline={
        profile.trade === "other"
          ? profile.tradeLabel
          : trades[profile.trade].name
      }
      profile={profile}
      saved={saved.slice(0, 12)}
    />
  );
}
