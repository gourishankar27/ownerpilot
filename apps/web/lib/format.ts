const usd = new Intl.NumberFormat("en-US", {
  currency: "USD",
  style: "currency",
});

export function formatUsd(amount: number) {
  return usd.format(amount);
}

/** Stored money columns keep their original `_inr` names; show people the real currency. */
export function fieldLabel(field: string) {
  return field.replace(/_inr$/, "_usd");
}
