"use client";

import { useState } from "react";

import { Problem } from "@/components/owner/screen";

/** Sends a link with the phone's own share sheet, or copies it. */
export function ShareLink({
  url,
  message,
  label,
}: {
  url: string;
  /** Goes before the link. */
  message: string;
  label: string;
}) {
  const [copied, setCopied] = useState(false);
  const [problem, setProblem] = useState(false);

  async function copy(text: string) {
    setProblem(false);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setProblem(true);
    }
  }

  async function share() {
    if (!navigator.share) return copy(`${message} ${url}`);
    try {
      await navigator.share({ text: message, url });
    } catch (error) {
      // Closing the share sheet is not a problem.
      if ((error as Error).name !== "AbortError") await copy(url);
    }
  }

  return (
    <>
      <p className="rounded-xl bg-[var(--op-tint)] px-3 py-2.5 font-semibold break-all select-all">
        {url}
      </p>
      <button className="op-button" onClick={share} type="button">
        {label}
      </button>
      <button
        className="op-link self-center"
        onClick={() => copy(url)}
        type="button"
      >
        <span aria-live="polite">{copied ? "Copied" : "Copy the link"}</span>
      </button>
      {problem ? (
        <Problem>
          We could not copy it. Press and hold the link above instead.
        </Problem>
      ) : null}
    </>
  );
}
