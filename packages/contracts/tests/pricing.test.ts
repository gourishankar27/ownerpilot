import assert from "node:assert/strict";
import { test } from "node:test";

import {
  feeCents,
  hourlyAt,
  judgeOffer,
  priceToKeep,
  suggestJobPrice,
  suggestProductPrice,
} from "../src/pricing.ts";

test("a job price matches a hand calculation", () => {
  // Costs $455, 8 hours at $45 = $360. $815 + 10% = $896.50, up to $900.
  assert.deepEqual(
    suggestJobPrice({ costs: 45500, minutes: 480, hourlyCents: 4500 }),
    { price: 90000, costs: 45500, time: 36000, cushion: 8500, fee: 0 },
  );
});

test("a job already on a tidy price is not pushed up", () => {
  // $100 of time + 10% = $110.
  assert.equal(
    suggestJobPrice({ costs: 0, minutes: 120, hourlyCents: 5000 }).price,
    11000,
  );
});

test("a product price matches a hand calculation", () => {
  // Costs $14 + 12 minutes at $30 = $6. $20 + 10% = $22.
  // $22 / 0.85 = $25.89, up to $25.99. The 15% fee is $3.90.
  assert.deepEqual(
    suggestProductPrice({
      costs: 1400,
      minutes: 12,
      hourlyCents: 3000,
      feeBps: 1500,
      feeFixedCents: 0,
    }),
    { price: 2599, costs: 1400, time: 600, cushion: 209, fee: 390 },
  );
});

test("the parts always add up to the price and the goal is always met", () => {
  for (let costs = 0; costs < 6000; costs += 137) {
    for (const [feeBps, feeFixedCents] of [
      [0, 0],
      [1500, 0],
      [950, 45],
      [1360, 40],
      [9000, 30],
    ]) {
      const input = {
        costs,
        minutes: 17,
        hourlyCents: 3500,
        feeBps,
        feeFixedCents,
      };
      const parts = suggestProductPrice(input);
      assert.equal(
        parts.costs + parts.time + parts.cushion + parts.fee,
        parts.price,
      );
      assert.equal(parts.price % 100, 99);
      assert.ok(parts.cushion >= (parts.costs + parts.time) / 10);
      assert.ok(hourlyAt(parts.price, { ...input, fee: parts.fee })! >= 3500);
    }
  }
});

test("the lowest price is the first that does not lose money", () => {
  const fee = { feeBps: 1360, feeFixedCents: 40 };
  for (let needed = 1; needed < 5000; needed += 61) {
    const price = priceToKeep(needed, fee);
    assert.ok(price - feeCents(price, fee) >= needed);
    assert.ok(price - 1 - feeCents(price - 1, fee) < needed);
  }
});

test("nothing typed yet suggests nothing", () => {
  const empty = { costs: 0, minutes: 0, hourlyCents: 4500 };
  assert.equal(suggestJobPrice(empty).price, 0);
  assert.equal(
    suggestProductPrice({ ...empty, feeBps: 1500, feeFixedCents: 30 }).price,
    0,
  );
  assert.equal(hourlyAt(1000, { costs: 0, minutes: 0 }), null);
});

test("an offer is judged against costs, time and the cushion", () => {
  // Costs $200 and 6 hours at $50 are $500, or $550 with the cushion.
  const at = (offer: number, minutes = 360) =>
    judgeOffer({ offer, costs: 20000, minutes, hourlyCents: 5000 });
  assert.deepEqual(at(55000), { answer: "yes", needed: 50000 });
  assert.equal(at(54999).answer, "tight");
  assert.equal(at(50000).answer, "tight");
  assert.equal(at(49999).answer, "low");
  assert.equal(at(20000).answer, "low");
  assert.equal(at(19999).answer, "loss");
  assert.equal(at(50000, 0).answer, "unknown");
});

test("the least to ask for is a tidy price that reaches the goal", () => {
  // $183 and 1.5 hours at $60 are $273.
  const { needed } = judgeOffer({
    offer: 25000,
    costs: 18300,
    minutes: 90,
    hourlyCents: 6000,
  });
  assert.equal(needed, 27500);
});
