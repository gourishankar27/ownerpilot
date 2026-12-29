import Link from "next/link";
import { redirect } from "next/navigation";

import { ActionButton } from "@/components/owner/action-button";
import { DeleteButton } from "@/components/owner/delete-button";
import { ReminderForm } from "@/components/owner/reminder-form";
import { Screen, Tip } from "@/components/owner/screen";
import { Stars } from "@/components/owner/stars";
import { appEnv } from "@/lib/env";
import { loadJobReview, requireJob, requireProfile } from "@/lib/owner/server";

export default async function JobReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const job = await requireJob((await params).id);
  const review = await loadJobReview(job.id);
  if (!review) redirect(`/jobs/${job.id}`);
  const link = `${appEnv.appUrl.replace(/\/$/, "")}/r/${review.token}`;
  const hello = `Hi${job.customerName ? ` ${job.customerName}` : ""}!`;
  const { stars, shown, writtenAt } = review;
  const decide = (show: boolean) => ({ shown: show, writtenAt });
  return (
    <Screen
      back={`/jobs/${job.id}`}
      label={profile.businessName}
      text={job.title}
      title={stars ? "Your review" : "Ask for a review"}
      trade={profile.trade}
    >
      {stars ? (
        <section aria-label="Review" className="op-card flex flex-col gap-3">
          <Stars stars={stars} />
          {review.words ? (
            <p className="break-words whitespace-pre-line">{review.words}</p>
          ) : null}
          <p className="font-bold break-words">{review.name}</p>
          <p>
            {shown
              ? "This is on your page."
              : "Only you can see this. Show it on your page?"}
          </p>
          {shown ? (
            <ActionButton
              body={decide(false)}
              look="plain"
              path={`/reviews/${job.id}`}
            >
              Take it off my page
            </ActionButton>
          ) : (
            <ActionButton body={decide(true)} path={`/reviews/${job.id}`}>
              Show it on my page
            </ActionButton>
          )}
          {shown === null ? (
            <ActionButton
              body={decide(false)}
              look="link"
              path={`/reviews/${job.id}`}
            >
              Not now
            </ActionButton>
          ) : null}
          <Link className="op-link self-start" href="/card">
            See my page
          </Link>
        </section>
      ) : (
        <ReminderForm
          message={`${hello} Thank you for choosing ${profile.businessName}. Could you write a short review? It takes a minute:\n\n${link}`}
          subject={`How was ${job.title}?`}
          to={{ phone: job.customerPhone, email: job.customerEmail }}
        />
      )}
      <Tip>
        {stars
          ? "You cannot change what they wrote. If they change it, it comes off your page until you say yes again."
          : "This link is only for this customer. Let them say what they think, good or bad, and do not offer something for a good one."}
      </Tip>
      <DeleteButton
        next={`/jobs/${job.id}`}
        path={`/reviews/${job.id}`}
        question={
          stars
            ? "Delete this review? Their link stops working too. This cannot be undone."
            : "Delete this link? It stops working for your customer."
        }
        what={stars ? "review" : "link"}
      />
    </Screen>
  );
}
