"use client";

import { useState } from "react";
import { Check } from "lucide-react";

import type { Profile, ProfileInput } from "@ownerpilot/contracts";

import { OwnerFrame } from "@/components/owner/frame";
import { ActionBar, Problem, Screen, Tip } from "@/components/owner/screen";
import { TradeArt } from "@/components/owner/trade-art";
import { errorText, saveWork } from "@/lib/owner/client";
import { money } from "@/lib/owner/money";
import { tradeKeys, trades } from "@/lib/owner/trades";

type Question = "trade" | "hourly" | "name";

/** The three setup questions. Also used to change the answers later. */
export function Setup({ profile }: { profile: Profile | null }) {
  const [question, setQuestion] = useState<Question>("trade");
  const [answers, setAnswers] = useState<ProfileInput>(
    profile ?? {
      trade: "chef",
      tradeLabel: "",
      hourlyCents: 4500,
      businessName: "",
      email: "",
      phone: "",
      timeZone: "",
    },
  );
  const [picked, setPicked] = useState(profile !== null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  function change(next: Partial<ProfileInput>) {
    setAnswers((current) => ({ ...current, ...next }));
  }

  function show(next: Question) {
    setQuestion(next);
    setProblem(null);
    window.scrollTo(0, 0);
  }

  async function finish(event: React.FormEvent) {
    event.preventDefault();
    if (!answers.businessName.trim()) {
      setProblem("Type a name first. Your own name works too.");
      return;
    }
    setSaving(true);
    setProblem(null);
    try {
      await saveWork<Profile>("/profile", {
        ...answers,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      } satisfies ProfileInput);
      // A full load, so every screen picks up the new colors and name.
      window.location.assign("/home");
    } catch (error) {
      setProblem(errorText(error));
      setSaving(false);
    }
  }

  if (question === "trade") {
    return (
      <OwnerFrame trade={picked ? answers.trade : "other"}>
        <main className="flex flex-1 flex-col gap-3.5 bg-[#fff3df] px-4 py-5">
          <p className="px-1 text-sm font-semibold text-[#5a4a30]">
            Question 1 of 3
          </p>
          <h1 className="op-title px-1 text-4xl">What do you do for work?</h1>
          <div className="grid grid-cols-2 gap-2.5">
            {tradeKeys.map((key) => {
              const on = picked && key === answers.trade;
              return (
                <button
                  key={key}
                  aria-pressed={on}
                  className="relative h-[134px] cursor-pointer overflow-hidden rounded-[22px] text-left text-white"
                  onClick={() => {
                    setPicked(true);
                    change({ trade: key });
                  }}
                  style={{
                    background: trades[key].main,
                    boxShadow: on
                      ? "0 0 0 3px #fff3df, 0 0 0 7px #17181c"
                      : `0 4px 0 ${trades[key].dark}`,
                  }}
                  type="button"
                >
                  <TradeArt
                    className="absolute -right-2 -bottom-3.5 size-28"
                    trade={key}
                  />
                  <span className="op-num absolute top-3 left-3.5 w-[130px] text-lg leading-[1.05]">
                    {trades[key].name}
                  </span>
                  {on ? (
                    <span className="absolute bottom-3 left-3 grid size-[30px] place-items-center rounded-full bg-white text-[#17181c]">
                      <Check aria-hidden="true" size={18} strokeWidth={3.5} />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {picked && answers.trade === "other" ? (
            <label className="op-card flex flex-col gap-2 font-semibold">
              What do you call your work?
              <input
                className="op-input"
                maxLength={60}
                onChange={(event) => change({ tradeLabel: event.target.value })}
                placeholder="For example, dog walker"
                value={answers.tradeLabel}
              />
            </label>
          ) : null}
        </main>
        <div className="sticky bottom-0 bg-[#fff3df] px-4 pt-3 pb-[max(22px,env(safe-area-inset-bottom))]">
          <button
            className="op-button"
            disabled={!picked}
            onClick={() => show("hourly")}
            type="button"
          >
            {picked ? "Continue" : "Pick one to continue"}
          </button>
        </div>
      </OwnerFrame>
    );
  }

  if (question === "hourly") {
    const step = (cents: number) =>
      change({
        hourlyCents: Math.min(
          30000,
          Math.max(1000, answers.hourlyCents + cents),
        ),
      });
    return (
      <OwnerFrame trade={answers.trade}>
        <Screen
          footer={
            <ActionBar>
              <button
                className="op-button"
                onClick={() => show("name")}
                type="button"
              >
                Continue
              </button>
            </ActionBar>
          }
          label="Question 2 of 3"
          text="Every price you make will aim for this."
          title="What should an hour of your time earn?"
          trade={answers.trade}
        >
          <div className="op-card flex flex-col items-center gap-3.5 px-4 py-6">
            <svg aria-hidden="true" className="w-[270px]" viewBox="0 0 260 140">
              <path
                d="M20 130a110 110 0 0 1 220 0"
                fill="none"
                stroke="var(--op-tint)"
                strokeLinecap="round"
                strokeWidth="22"
              />
              <path
                d="M20 130a110 110 0 0 1 220 0"
                fill="none"
                pathLength="100"
                stroke="var(--op-main)"
                strokeDasharray={`${Math.min(100, answers.hourlyCents / 150)} 200`}
                strokeLinecap="round"
                strokeWidth="22"
              />
            </svg>
            <div aria-live="polite" className="-mt-[92px] text-center">
              <div className="op-num text-[76px] leading-none">
                {money(answers.hourlyCents)}
              </div>
              <div className="pt-3 font-semibold">an hour</div>
            </div>
            <div className="flex gap-3.5">
              <button
                aria-label="Lower hourly pay"
                className="op-step h-14 w-[68px] rounded-[18px] text-3xl"
                onClick={() => step(-500)}
                type="button"
              >
                −
              </button>
              <button
                aria-label="Raise hourly pay"
                className="op-step h-14 w-[68px] rounded-[18px] text-3xl"
                onClick={() => step(500)}
                type="button"
              >
                +
              </button>
            </div>
          </div>
          <Tip>
            Not sure? Start with what a job would pay you, then add a little.
            Nobody pays you for days off. You can change this any time.
          </Tip>
          <button
            className="op-link self-start"
            onClick={() => show("trade")}
            type="button"
          >
            Change my kind of work
          </button>
        </Screen>
      </OwnerFrame>
    );
  }

  return (
    <OwnerFrame trade={answers.trade}>
      <form className="flex flex-1 flex-col" onSubmit={finish}>
        <Screen
          footer={
            <ActionBar>
              <button className="op-button" disabled={saving} type="submit">
                {saving ? "Saving..." : "Save and start"}
              </button>
            </ActionBar>
          }
          label="Question 3 of 3"
          text="Customers see it on your quotes."
          title="What is your business called?"
          trade={answers.trade}
        >
          <div className="op-card flex flex-col gap-4">
            <label className="flex flex-col gap-2 font-semibold">
              Business name
              <input
                autoComplete="organization"
                className="op-input"
                maxLength={160}
                onChange={(event) =>
                  change({ businessName: event.target.value })
                }
                placeholder="Your own name works too"
                value={answers.businessName}
              />
            </label>
            <label className="flex flex-col gap-2 font-semibold">
              <span>
                Phone for your quotes{" "}
                <span className="op-quiet font-normal">(optional)</span>
              </span>
              <input
                autoComplete="tel"
                className="op-input"
                maxLength={40}
                onChange={(event) => change({ phone: event.target.value })}
                type="tel"
                value={answers.phone}
              />
            </label>
            <label className="flex flex-col gap-2 font-semibold">
              <span>
                Email for your quotes{" "}
                <span className="op-quiet font-normal">(optional)</span>
              </span>
              <input
                autoComplete="email"
                className="op-input"
                maxLength={200}
                onChange={(event) => change({ email: event.target.value })}
                type="email"
                value={answers.email}
              />
            </label>
          </div>
          {problem ? <Problem>{problem}</Problem> : null}
          <button
            className="op-link self-start"
            onClick={() => show("hourly")}
            type="button"
          >
            Back to hourly pay
          </button>
        </Screen>
      </form>
    </OwnerFrame>
  );
}
