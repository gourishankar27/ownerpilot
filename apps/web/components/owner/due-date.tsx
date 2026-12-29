"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Invoice, Job } from "@ownerpilot/contracts";

import { Problem } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";

export function DueDate({
  jobId,
  invoice,
}: {
  jobId: string;
  invoice: Invoice;
}) {
  const router = useRouter();
  const [day, setDay] = useState(invoice.dueOn);
  const [problem, setProblem] = useState<string | null>(null);

  async function change(next: string) {
    setDay(next);
    setProblem(null);
    if (!next) return;
    try {
      await saveWork<Job>(`/jobs/${jobId}/invoice`, { dueOn: next });
      router.refresh();
    } catch (error) {
      setDay(invoice.dueOn);
      setProblem(errorText(error));
    }
  }

  return (
    <div className="op-card flex flex-col gap-2">
      <label className="op-row font-semibold">
        Pay by
        <input
          className="op-input w-auto"
          min={invoice.issuedOn}
          onChange={(event) => void change(event.target.value)}
          type="date"
          value={day}
        />
      </label>
      {problem ? <Problem>{problem}</Problem> : null}
    </div>
  );
}
