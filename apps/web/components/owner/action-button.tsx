"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Problem } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";

/** One tap that changes something, then shows the result. */
export function ActionButton({
  path,
  body = {},
  method,
  next,
  look = "main",
  label,
  children,
}: {
  path: string;
  body?: unknown;
  method?: "POST" | "DELETE";
  /** Where to go afterwards. Stays here when left out. */
  next?: string;
  look?: "main" | "plain" | "link";
  /** Read aloud instead of the text, when the text alone is unclear. */
  label?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const looks = {
    main: "op-button",
    plain: "op-button op-button-plain",
    link: "op-link self-start",
  };
  return (
    <>
      <button
        aria-label={label}
        className={looks[look]}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setProblem(null);
          try {
            await saveWork(path, body, method);
            if (next) router.push(next);
            router.refresh();
            if (!next) setBusy(false);
          } catch (error) {
            setProblem(errorText(error));
            setBusy(false);
          }
        }}
        type="button"
      >
        {children}
      </button>
      {problem ? <Problem>{problem}</Problem> : null}
    </>
  );
}
