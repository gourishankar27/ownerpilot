import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";
import { openAi } from "./ai";

let ai: Awaited<ReturnType<typeof openAi>>;
test.beforeAll(async () => {
  ai = await openAi();
});
test.afterAll(() => ai.close());

test("the helper answers from saved numbers, until the questions run out", async ({
  page,
}) => {
  await signUp(page);
  await setUp(page, { trade: "mech", hourlyCents: 6000 });
  await callWork(page, "/jobs", {
    title: "Front brakes",
    customerName: "Sam",
    costs: [{ label: "Parts", cents: 16500 }],
    minutes: 180,
    hourlyCents: 6000,
    priceCents: 40000,
    isSample: false,
  });
  await page.goto("/ask");
  const card = page.getByRole("region", { name: "The helper" });
  await expect(card.getByText("5 questions left this month")).toBeVisible();
  await card.getByRole("button", { name: "Ask" }).click();
  await expect(card.getByText("Type your question first.")).toBeVisible();

  ai.reply = { known: true, answer: "You priced it at $400.", refs: ["J1"] };
  await card.getByLabel("Ask your own question").fill("What are the brakes?");
  await card.getByRole("button", { name: "Ask" }).click();
  const answer = card.getByRole("article", { name: "Answer" });
  await expect(answer.getByText("You priced it at $400.")).toBeVisible();
  await expect(answer.getByText("What are the brakes?")).toBeVisible();
  await expect(card.getByText("4 questions left this month")).toBeVisible();
  expect(ai.sent.at(-1)).toContain("Front brakes");

  // A failure is said plainly and does not use up a question.
  ai.reply = null;
  await card.getByLabel("Ask your own question").fill("And now?");
  await card.getByRole("button", { name: "Ask" }).click();
  await expect(card.getByText(/was not counted/)).toBeVisible();
  await expect(card.getByLabel("Ask your own question")).toHaveValue(
    "And now?",
  );
  await expect(card.getByText("4 questions left this month")).toBeVisible();

  ai.reply = { known: false, answer: "I do not know that yet.", refs: [] };
  for (let left = 3; left >= 0; left--) {
    await callWork(page, "/helper", { question: "Again?" });
  }
  await page.reload();
  await expect(
    card.getByText(/You have used your 5 questions this month/),
  ).toBeVisible();
  await expect(card.getByRole("button", { name: "Ask" })).toBeDisabled();
  // The quick answers still work.
  await page.getByText("What did I make this month?").click();
  await expect(
    page.getByRole("group").getByText("Finish a job and it is").first(),
  ).toBeVisible();
});
