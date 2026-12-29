"use client";

import { useState } from "react";
import { Star } from "lucide-react";

import type { PublicReview, ReviewInput } from "@ownerpilot/contracts";

import { Problem, Tip } from "@/components/owner/screen";
import { Stars } from "@/components/owner/stars";

const FAILED = "Not sent. Check your connection and try again.";

export function ReviewForm({
  review,
  token,
}: {
  review: PublicReview;
  token: string;
}) {
  const [saved, setSaved] = useState(review);
  const [writing, setWriting] = useState(review.stars === null);
  const [stars, setStars] = useState(review.stars ?? 0);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function send(method: "POST" | "DELETE", body?: ReviewInput) {
    setBusy(true);
    setProblem(null);
    try {
      const response = await fetch(`/api/reviews/${token}`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const answer = await response.json();
      if (response.ok) {
        const next = answer as PublicReview;
        setSaved(next);
        setStars(next.stars ?? 0);
        setWriting(false);
        window.scrollTo(0, 0);
      } else
        setProblem(
          response.status < 500 && typeof answer.detail === "string"
            ? answer.detail
            : FAILED,
        );
    } catch {
      setProblem(FAILED);
    }
    setBusy(false);
  }

  if (saved.isOwner)
    return (
      <Tip>
        This is the page your customer sees. Only they can write the review, so
        send them the link.
      </Tip>
    );

  if (!writing)
    return (
      <section className="op-card flex flex-col gap-3" role="status">
        {saved.stars ? (
          <>
            <h2 className="op-num text-2xl">Thank you!</h2>
            <Stars stars={saved.stars} />
            {saved.words ? (
              <p className="break-words whitespace-pre-line">{saved.words}</p>
            ) : null}
            <p className="font-bold break-words">{saved.name}</p>
            <p>
              {saved.businessName} can show this on their page. You can change
              it or take it back with this same link.
            </p>
          </>
        ) : (
          <>
            <h2 className="op-num text-2xl">Your review is gone</h2>
            <p>Changed your mind? You can write a new one.</p>
          </>
        )}
        <button
          className="op-button op-button-plain"
          onClick={() => setWriting(true)}
          type="button"
        >
          {saved.stars ? "Change it" : "Write a new one"}
        </button>
        {saved.stars ? (
          <button
            className="op-link self-center"
            disabled={busy}
            onClick={() => send("DELETE")}
            type="button"
          >
            Take my review back
          </button>
        ) : null}
        {problem ? <Problem>{problem}</Problem> : null}
      </section>
    );

  return (
    <form
      className="flex flex-col gap-3.5"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const name = String(form.get("name")).trim();
        if (!stars) setProblem("Tap the stars first.");
        else if (!name) setProblem("Add your name, or just your first name.");
        else
          void send("POST", { stars, words: String(form.get("words")), name });
      }}
    >
      <div className="op-card flex flex-col gap-4">
        <fieldset className="min-w-0">
          <legend className="pb-1 font-semibold">Your stars</legend>
          <div className="flex">
            {[1, 2, 3, 4, 5].map((star) => (
              <label
                key={star}
                className="grid size-13 cursor-pointer place-items-center rounded-xl has-focus-visible:outline-3"
              >
                <input
                  aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
                  checked={stars === star}
                  className="sr-only"
                  name="stars"
                  onChange={() => setStars(star)}
                  type="radio"
                  value={star}
                />
                <Star
                  aria-hidden="true"
                  fill={star <= stars ? "var(--op-accent)" : "none"}
                  size={38}
                  strokeWidth={1.8}
                />
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-2 font-semibold">
          <span>
            What was it like?{" "}
            <span className="op-quiet font-normal">(optional)</span>
          </span>
          <textarea
            className="op-input min-h-32 leading-relaxed"
            defaultValue={saved.words}
            maxLength={1000}
            name="words"
          />
        </label>
        <label className="flex flex-col gap-2 font-semibold">
          Your name, as people will see it
          <input
            autoComplete="given-name"
            className="op-input"
            defaultValue={saved.name}
            maxLength={80}
            name="name"
            placeholder="A first name is enough"
          />
        </label>
        <p className="op-quiet text-[15px]">
          {saved.businessName} can show your stars, words and name on a page
          that anyone with its link can open. Leave out anything private.
        </p>
      </div>
      {problem ? <Problem>{problem}</Problem> : null}
      <button className="op-button" disabled={busy} type="submit">
        {busy ? "Sending..." : "Send my review"}
      </button>
    </form>
  );
}
