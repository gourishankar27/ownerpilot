"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Problem } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";

/** Goes to a page of our payment company. */
export function PayButton({
  path,
  body = {},
  look = "main",
  children,
}: {
  path: string;
  body?: unknown;
  look?: "main" | "plain";
  children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // Coming back with the phone's back button shows this page as it was left.
  useEffect(() => {
    const again = () => setBusy(false);
    window.addEventListener("pageshow", again);
    return () => window.removeEventListener("pageshow", again);
  }, []);

  return (
    <>
      <button
        className={`op-button ${look === "plain" ? "op-button-plain" : ""}`}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setProblem(null);
          try {
            const { url } = await saveWork<{ url: string }>(path, body);
            window.location.assign(url);
          } catch (error) {
            setProblem(
              errorText(error).replace(/^Not saved\./, "Nothing changed."),
            );
            setBusy(false);
          }
        }}
        type="button"
      >
        {busy ? "One moment..." : children}
      </button>
      {problem ? <Problem>{problem}</Problem> : null}
    </>
  );
}

const TRIES = 10;

/** The payment company tells us a moment after someone paid. */
export function WaitForPlan() {
  const router = useRouter();
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (tries >= TRIES) return;
    const timer = setTimeout(() => {
      setTries(tries + 1);
      router.refresh();
    }, 2000);
    return () => clearTimeout(timer);
  }, [tries, router]);
  return (
    <section className="op-card flex flex-col gap-1" role="status">
      <h2 className="op-num text-xl">
        {tries < TRIES ? "Checking your payment..." : "This takes a bit longer"}
      </h2>
      <p>
        {tries < TRIES
          ? "Your plan starts here in a few seconds."
          : "Your plan starts by itself when the payment is confirmed. You do not need to pay again."}
      </p>
    </section>
  );
}
