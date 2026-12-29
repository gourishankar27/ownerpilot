import Link from "next/link";
import { ChevronRight } from "lucide-react";

import type { Review } from "@ownerpilot/contracts";

import { ActionButton } from "@/components/owner/action-button";
import { Stars } from "@/components/owner/stars";

/** On a finished job: ask for a review, or see what the customer wrote. */
export function ReviewCard({
  jobId,
  review,
}: {
  jobId: string;
  review?: Review;
}) {
  const page = `/jobs/${jobId}/review`;
  if (review)
    return (
      <Link className="op-card op-row min-h-[58px] py-2 font-bold" href={page}>
        {review.stars ? (
          <span className="flex flex-wrap items-center gap-x-3">
            Their review <Stars stars={review.stars} />
          </span>
        ) : (
          "Waiting for their review"
        )}
        <ChevronRight aria-hidden="true" className="flex-none" size={20} />
      </Link>
    );
  return (
    <section aria-label="Review" className="op-card flex flex-col gap-1">
      <h2 className="op-num text-xl">Are they happy?</h2>
      <p>Send them a link to write a review for your page.</p>
      <ActionButton look="link" next={page} path={page}>
        Ask for a review
      </ActionButton>
    </section>
  );
}

const detail = ({ stars, shown }: Review) =>
  shown ? "On your page" : stars && shown === null ? "New" : "Not on your page";

/** Every written review, on the owner's own page. */
export function ReviewList({ reviews }: { reviews: Review[] }) {
  return (
    <section aria-label="Your reviews" className="op-card">
      <h2 className="op-num text-xl">Your reviews</h2>
      {reviews.length ? (
        <ul>
          {reviews.map((review) => (
            <li key={review.jobId} className="op-line last:border-0">
              <Link
                className="op-row min-h-[62px] py-2"
                href={`/jobs/${review.jobId}/review`}
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <Stars stars={review.stars!} />
                  <span className="min-w-0 break-words">
                    <b>{review.name}</b>, {review.jobTitle}
                  </span>
                </span>
                <span className="flex flex-none items-center gap-1 text-[15px]">
                  {detail(review)}
                  <ChevronRight aria-hidden="true" size={20} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>
          None yet. Open a finished job and tap “Ask for a review”. You pick
          which ones show here.
        </p>
      )}
    </section>
  );
}
