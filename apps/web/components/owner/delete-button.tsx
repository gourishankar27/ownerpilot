"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Problem } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";

/** Asks once more on the page before anything is deleted. */
export function DeleteButton({
  path,
  what,
  next,
  question = `Delete this ${what} and everything in it? This cannot be undone.`,
}: {
  path: string;
  what: string;
  next: string;
  question?: string;
}) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (!asking) {
    return (
      <button
        className="op-link self-center"
        onClick={() => setAsking(true)}
        type="button"
      >
        Delete this {what}
      </button>
    );
  }
  return (
    <div className="op-card flex flex-col gap-4" role="group">
      <p className="font-semibold">{question}</p>
      <button
        autoFocus
        className="op-button op-button-plain"
        onClick={() => setAsking(false)}
        type="button"
      >
        Keep it
      </button>
      <button
        className="op-button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setProblem(null);
          try {
            await saveWork(path, null, "DELETE");
            router.replace(next);
            router.refresh();
          } catch (error) {
            setProblem(errorText(error));
            setBusy(false);
          }
        }}
        type="button"
      >
        {busy ? "Deleting..." : "Yes, delete it"}
      </button>
      {problem ? <Problem>{problem}</Problem> : null}
    </div>
  );
}
