"use client";

import { useState } from "react";

import { Problem } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";

const reasons = [
  ["wrong", "It is wrong"],
  ["harmful", "It is harmful or rude"],
  ["other", "Something else"],
] as const;

/** Tells the people who run the app about a bad answer of the helper. */
export function ReportAnswer({
  question,
  answer,
}: {
  question: string;
  answer: string;
}) {
  const [step, setStep] = useState<"closed" | "open" | "busy" | "sent">(
    "closed",
  );
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  if (step === "sent") {
    return (
      <p className="font-semibold" role="status">
        Thank you. We read every report.
      </p>
    );
  }
  if (step === "closed") {
    return (
      <button
        className="op-link min-h-11 self-start text-left"
        onClick={() => setStep("open")}
        type="button"
      >
        Report this answer
      </button>
    );
  }
  return (
    <form
      aria-label="Report this answer"
      className="flex flex-col gap-3 border-t-2 border-dotted border-[var(--op-dark)] pt-3"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!reason) {
          setProblem("Pick what is wrong first.");
          return;
        }
        setStep("busy");
        setProblem(null);
        try {
          await saveWork("/helper/report", { reason, question, answer, note });
          setStep("sent");
        } catch (error) {
          setProblem(errorText(error).replace(/^Not saved\./, "Not sent."));
          setStep("open");
        }
      }}
    >
      <fieldset className="flex flex-col gap-1">
        <legend className="font-bold">What is wrong with it?</legend>
        {reasons.map(([value, label]) => (
          <label key={value} className="flex min-h-11 items-center gap-3">
            <input
              checked={reason === value}
              className="size-5 accent-[var(--op-main)]"
              name="reason"
              onChange={() => setReason(value)}
              type="radio"
            />
            {label}
          </label>
        ))}
      </fieldset>
      <label className="flex flex-col gap-2 font-semibold">
        Anything to add? You can skip this.
        <textarea
          className="op-input min-h-[72px] resize-none bg-white"
          maxLength={500}
          onChange={(event) => setNote(event.target.value)}
          value={note}
        />
      </label>
      {problem ? <Problem>{problem}</Problem> : null}
      <p className="text-[15px]">
        This sends us your question, the answer and your note.
      </p>
      <button className="op-button" disabled={step === "busy"} type="submit">
        {step === "busy" ? "Sending..." : "Send report"}
      </button>
    </form>
  );
}
