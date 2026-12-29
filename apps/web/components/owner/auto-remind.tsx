"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Invoice, Job } from "@ownerpilot/contracts";

import { Problem } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";

/** Turns polite emails about a late invoice on or off. */
export function AutoRemind({
  jobId,
  invoice,
  email: savedEmail,
}: {
  jobId: string;
  invoice: Invoice;
  email: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState(savedEmail);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const on = invoice.autoRemind;

  async function change(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setProblem(null);
    try {
      await saveWork<Job>(`/jobs/${jobId}/reminders`, {
        autoRemind: !on,
        customerEmail: email,
      });
      router.refresh();
    } catch (error) {
      setProblem(errorText(error));
    }
    setSaving(false);
  }

  return (
    <form className="op-card flex flex-col gap-3" onSubmit={change}>
      <h2 className="op-num text-xl">
        {on ? "Reminders are on" : "Remind them for me"}
      </h2>
      <p>
        If this is late, we email your customer 1, 7 and 14 days after the due
        date. It stops when you mark it paid.
      </p>
      {on ? (
        <p>
          Emails go to <b className="break-all">{savedEmail}</b>.
          {invoice.sentAt ? "" : " They start after you send the invoice."}
          {invoice.lastReminderAt
            ? ` Last one: ${new Date(invoice.lastReminderAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}.`
            : ""}
        </p>
      ) : (
        <label className="flex flex-col gap-2 font-semibold">
          Your customer’s email
          <input
            className="op-input"
            maxLength={200}
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
      )}
      {problem ? <Problem>{problem}</Problem> : null}
      <button
        className="op-button op-button-plain"
        disabled={saving}
        type="submit"
      >
        {on ? "Turn reminders off" : "Turn reminders on"}
      </button>
    </form>
  );
}
