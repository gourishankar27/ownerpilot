import { expect } from "@playwright/test";

import { callWork, setUp, signUp, test } from "./account";
import { openAi } from "./ai";

// Kept in one file, so only one stand-in listens at a time.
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

  await answer.getByRole("button", { name: "Report this answer" }).click();
  await answer.getByRole("button", { name: "Send report" }).click();
  await expect(answer.getByText("Pick what is wrong first.")).toBeVisible();
  await answer.getByLabel("It is wrong").check();
  await answer.getByLabel(/Anything to add/).fill("It was $450.");
  await answer.getByRole("button", { name: "Send report" }).click();
  await expect(answer.getByText("Thank you.")).toBeVisible();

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

test("a spoken job is filled in, checked and only then saved", async ({
  page,
}) => {
  // Stands in for the phone's speech recognition: hears one more line each time.
  await page.addInitScript(() => {
    const lines = ["dinner for ten for Maria", "300 of food, eight hours"];
    Object.assign(window, {
      SpeechRecognition: class {
        onresult = (event: unknown) => void event;
        onend = () => {};
        start() {
          const transcript = lines.shift();
          setTimeout(() => {
            this.onresult({ results: [[{ transcript }]] });
            this.onend();
          }, 50);
        }
        stop() {}
        abort() {}
      },
    });
  });
  await signUp(page);
  await setUp(page, { trade: "chef", hourlyCents: 5000 });
  await page.goto("/jobs/new");
  await page.getByRole("link", { name: "Say it instead of typing" }).click();
  await page.getByRole("button", { name: "Start talking" }).click();
  const heard = page.getByLabel("What I heard");
  await expect(heard).toHaveValue("dinner for ten for Maria");
  await page.getByRole("button", { name: "Start talking" }).click();
  await expect(heard).toHaveValue(
    "dinner for ten for Maria 300 of food, eight hours",
  );

  ai.reply = {
    is_job: true,
    title: "Dinner for 10",
    customer: "Maria",
    costs: [{ name: "Food", dollars: 300 }],
    hours: 8,
    price: null,
    work_day: "2099-06-12",
    includes: ["Cooking and serving for ten"],
  };
  await page.getByRole("button", { name: "Fill in the price for me" }).click();
  await expect(page.getByText(/Nothing is saved or sent yet/)).toBeVisible();
  await expect(page.getByText(/“dinner for ten for Maria/)).toBeVisible();
  await expect(page.getByText("June 12, 2099")).toBeVisible();
  await expect(page.getByLabel("What is the job?")).toHaveValue(
    "Dinner for 10",
  );
  await expect(page.getByLabel("Who is it for?")).toHaveValue("Maria");
  await expect(page.getByLabel("Amount for Food")).toHaveValue("300");
  await page.getByLabel("Amount for Food").fill("320");
  // $320 + 8 x $50 = $720, plus 10% is $792, up to $795.
  await page.getByRole("button", { name: "Use $795" }).click();

  await page.getByRole("link", { name: "Make the quote" }).click();
  await expect(page.getByLabel("Included, line 1")).toHaveValue(
    "Cooking and serving for ten",
  );
  await expect(page.getByLabel(/Day of the work/)).toHaveValue("2099-06-12");
});

test("without speech recognition the keyboard is enough", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, {
      SpeechRecognition: undefined,
      webkitSpeechRecognition: undefined,
    });
  });
  await signUp(page);
  await setUp(page, { trade: "mech", hourlyCents: 6000 });
  await page.goto("/jobs/speak");
  await expect(page.getByRole("button", { name: /talking/ })).toHaveCount(0);
  await page.getByLabel("Say it or type it").fill("brakes for Sam");
  ai.reply = {
    is_job: true,
    title: "Brakes",
    customer: "Sam",
    costs: [],
    hours: null,
    price: 400,
    work_day: null,
    includes: [],
  };
  await page.getByRole("button", { name: "Fill in the price for me" }).click();
  await expect(page.getByText(/did not hear how long/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Use $400" })).toBeVisible();
});
