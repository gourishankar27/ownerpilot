"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Mic, Square } from "lucide-react";

import type { Helper, Profile, SpokenJob } from "@ownerpilot/contracts";

import { QuestionsLeft } from "@/components/owner/ask-form";
import { PriceForm } from "@/components/owner/price-form";
import { ActionBar, Problem, Screen, Tip } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";
import { useListening } from "@/lib/owner/listen";
import { starters } from "@/lib/owner/starters";

const LONGEST = 1500;

export function SpeakForm({
  profile,
  customers,
  helper,
}: {
  profile: Profile;
  customers: string[];
  helper: Helper;
}) {
  const [text, setText] = useState("");
  const [job, setJob] = useState<SpokenJob | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // What was there before this stretch of speech.
  const before = useRef("");
  const ears = useListening((words) =>
    setText(
      [before.current, words].filter(Boolean).join(" ").slice(0, LONGEST),
    ),
  );

  async function send(event: React.FormEvent) {
    event.preventDefault();
    ears.stop();
    if (!text.trim()) {
      setProblem("Say or type something about the job first.");
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      setJob(await saveWork<SpokenJob>("/helper/job", { text }));
      window.scrollTo(0, 0);
    } catch (error) {
      setProblem(
        errorText(error).replace(/^Not saved\./, "That did not work."),
      );
      setBusy(false);
    }
  }

  if (job) {
    const starter = starters[profile.trade];
    return (
      <PriceForm
        customerName={job.customerName}
        customers={customers}
        heard={text.trim()}
        intro="Nothing is saved or sent yet. Check every number first."
        profile={profile}
        start={{
          title: job.title,
          costs: job.costs.length
            ? job.costs
            : starter.costs.map((label) => ({ label, cents: 0 })),
          minutes: job.minutes,
          priceCents: job.priceCents,
          includes: job.includes,
          checklist: [],
        }}
        workDate={job.workDate}
      />
    );
  }

  return (
    <form className="flex flex-1 flex-col" onSubmit={send}>
      <Screen
        back="/jobs/new"
        footer={
          <ActionBar>
            <button
              className="op-button"
              disabled={busy || !helper.left}
              type="submit"
            >
              {busy ? "Working it out..." : "Fill in the price for me"}
            </button>
          </ActionBar>
        }
        label={profile.businessName}
        text="You check it before anything is saved."
        title="Tell me about the job"
        trade={profile.trade}
      >
        {ears.available ? (
          <section className="op-card flex flex-col items-center gap-3 py-6 text-center">
            <button
              aria-label={ears.listening ? "Stop listening" : "Start talking"}
              className={`grid size-24 cursor-pointer place-items-center rounded-full ${
                ears.listening
                  ? "bg-[#17181c] text-white motion-safe:animate-pulse"
                  : "bg-[var(--op-main)] text-white shadow-[0_5px_0_var(--op-dark)]"
              }`}
              disabled={busy || !helper.left}
              onClick={() => {
                if (ears.listening) return ears.stop();
                before.current = text.trim();
                ears.start();
              }}
              type="button"
            >
              {ears.listening ? (
                <Square aria-hidden="true" fill="currentColor" size={32} />
              ) : (
                <Mic aria-hidden="true" size={42} strokeWidth={2.2} />
              )}
            </button>
            <p aria-live="polite" className="font-bold">
              {ears.listening
                ? "I am listening..."
                : text
                  ? "Tap to add more"
                  : "Tap and talk"}
            </p>
          </section>
        ) : null}
        {ears.problem ? <Problem>{ears.problem}</Problem> : null}

        <label className="op-card flex flex-col gap-2 font-semibold">
          {ears.available ? "What I heard" : "Say it or type it"}
          <textarea
            className="op-input min-h-[132px] resize-none"
            maxLength={LONGEST}
            onChange={(event) => setText(event.target.value)}
            placeholder={
              ears.available
                ? "Your words show up here. You can fix them."
                : "Tap here, then the microphone on your keyboard."
            }
            readOnly={ears.listening}
            value={text}
          />
        </label>
        {problem ? <Problem>{problem}</Problem> : null}

        <Tip>
          <b className="block">For example</b>“{starters[profile.trade].spoken}”
        </Tip>
        <p className="op-quiet px-1 text-[15px]">
          Each spoken job counts as one question.{" "}
          <QuestionsLeft helper={helper} />
          {helper.left ? "." : ""} Your phone or browser turns your voice into
          words. Only the words go to our AI service.{" "}
          <Link className="underline" href="/privacy">
            Privacy
          </Link>
        </p>
      </Screen>
    </form>
  );
}
