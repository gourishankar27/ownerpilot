"use client";

import { useState } from "react";

import type { Job } from "@ownerpilot/contracts";

import { errorText } from "@/lib/owner/client";
import { Problem } from "@/components/owner/screen";

/** A ready message, sent from the person's own phone or email. */
export function ReminderForm({
  job,
  message,
  subject,
}: {
  job: Job;
  message: string;
  subject: string;
}) {
  const [text, setText] = useState(message);
  const [copied, setCopied] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const phone = job.customerPhone.replace(/[^\d+]/g, "");
  const body = encodeURIComponent(text);

  return (
    <div className="op-card flex flex-col gap-3">
      <label className="flex flex-col gap-2 font-semibold">
        Your message
        <textarea
          className="op-input min-h-60 leading-relaxed font-normal"
          onChange={(event) => {
            setText(event.target.value);
            setCopied(false);
          }}
          value={text}
        />
      </label>
      <a className="op-button" href={`sms:${phone}?&body=${body}`}>
        Text it
      </a>
      <a
        className="op-button op-button-plain"
        href={`mailto:${encodeURIComponent(job.customerEmail)}?subject=${encodeURIComponent(subject)}&body=${body}`}
      >
        Email it
      </a>
      <button
        className="op-link self-center"
        onClick={async () => {
          setProblem(null);
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
          } catch (error) {
            setProblem(errorText(error));
          }
        }}
        type="button"
      >
        {copied ? "Copied" : "Copy the message"}
      </button>
      {problem ? <Problem>{problem}</Problem> : null}
    </div>
  );
}
