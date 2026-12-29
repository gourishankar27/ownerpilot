"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import type { Answer, Helper } from "@ownerpilot/contracts";

import { ReportAnswer } from "@/components/owner/report-answer";
import { Problem } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";
import { longDate } from "@/lib/owner/dates";

const LONGEST = 300;

const examples = {
  jobs: [
    "Which customer paid me the most?",
    "What do I spend the most on?",
    "Which jobs paid less than my goal?",
  ],
  products: [
    "Which product makes me the most?",
    "Which month was my best?",
    "Which products have not sold yet?",
  ],
};

export function QuestionsLeft({ helper }: { helper: Helper }) {
  return helper.left ? (
    <>
      {helper.left} {helper.left === 1 ? "question" : "questions"} left this
      month
    </>
  ) : (
    <>
      You have used your {helper.limit} questions this month. New ones come on{" "}
      {longDate(helper.renewsOn)}.
    </>
  );
}

/** A question of the person's own, answered by the AI helper. */
export function AskForm({
  helper: first,
  selling,
}: {
  helper: Helper;
  selling: boolean;
}) {
  const [helper, setHelper] = useState(first);
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function ask(event: React.FormEvent) {
    event.preventDefault();
    const text = question.trim();
    if (!text) {
      setProblem("Type your question first.");
      return;
    }
    setBusy(true);
    setProblem(null);
    setAnswer(null);
    try {
      const reply = await saveWork<Answer>("/helper", { question: text });
      setAnswer(reply);
      setAsked(text);
      setHelper(reply.helper);
      setQuestion("");
    } catch (error) {
      setProblem(errorText(error).replace(/^Not saved\./, "No answer came."));
    }
    setBusy(false);
  }

  return (
    <section aria-label="The helper" className="op-card flex flex-col gap-3">
      <form className="flex flex-col gap-3" onSubmit={ask}>
        <label className="flex flex-col gap-2">
          <span className="op-num text-xl">Ask your own question</span>
          <textarea
            className="op-input min-h-[84px] resize-none"
            disabled={!helper.left}
            maxLength={LONGEST}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="About your jobs, customers or money"
            value={question}
          />
        </label>
        {helper.left && !answer && !question ? (
          <div
            aria-label="Examples"
            className="flex flex-wrap gap-2"
            role="group"
          >
            {examples[selling ? "products" : "jobs"].map((example) => (
              <button
                key={example}
                className="op-chip"
                onClick={() => setQuestion(example)}
                type="button"
              >
                {example}
              </button>
            ))}
          </div>
        ) : null}
        <button
          className="op-button"
          disabled={busy || !helper.left}
          type="submit"
        >
          {busy ? "Looking at your numbers..." : "Ask"}
        </button>
        <p className="op-quiet text-[15px]">
          <QuestionsLeft helper={helper} />
        </p>
      </form>
      <div aria-live="polite" className="flex flex-col gap-3 empty:hidden">
        {problem ? <Problem>{problem}</Problem> : null}
        {answer ? (
          <article
            aria-label="Answer"
            className="flex flex-col gap-2 rounded-2xl bg-[var(--op-tint)] p-4"
          >
            <p className="text-[15px] font-semibold text-[var(--op-dark)]">
              {asked}
            </p>
            <p className="text-lg leading-snug break-words">{answer.answer}</p>
            {answer.sources.length ? (
              <ul aria-label="Check it here">
                {answer.sources.map(({ kind, id, title }) => (
                  <li key={id}>
                    <Link
                      className="op-row min-h-11 font-bold text-[var(--op-dark)]"
                      href={`/${kind}s/${id}`}
                    >
                      <span className="min-w-0 break-words">{title}</span>
                      <ChevronRight
                        aria-hidden="true"
                        className="flex-none"
                        size={18}
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="op-quiet text-[15px]">
              Written by AI from your saved numbers. It can be wrong, so check
              what matters.
            </p>
            <ReportAnswer
              key={answer.answer}
              answer={answer.answer}
              question={asked}
            />
          </article>
        ) : null}
      </div>
      <p className="op-quiet text-[15px]">
        Your question, saved numbers and customer names go to our AI service.
        Emails, phone numbers, notes and photos never do.{" "}
        <Link className="underline" href="/privacy">
          Privacy
        </Link>
      </p>
    </section>
  );
}
