import type { Metadata } from "next";

import { OwnerFrame } from "@/components/owner/frame";
import { ReviewForm } from "@/components/owner/review-form";
import { Screen } from "@/components/owner/screen";
import { loadPublicReview } from "@/lib/owner/public";

export const metadata: Metadata = {
  title: "Write a review | OwnerPilot",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** The customer's own link. Whoever has it can write this one review. */
export default async function WriteReviewPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const review = await loadPublicReview(token);
  if (!review)
    return (
      <OwnerFrame trade="other">
        <main className="flex flex-1 flex-col justify-center px-4 py-10">
          <div className="op-card flex flex-col gap-3">
            <h1 className="op-title">This link does not work anymore</h1>
            <p>Ask the person who sent it for a new one.</p>
          </div>
        </main>
      </OwnerFrame>
    );
  return (
    <OwnerFrame trade={review.trade}>
      <Screen
        label={review.businessName}
        text={review.jobTitle}
        title="How did it go?"
        trade={review.trade}
      >
        <ReviewForm review={review} token={token} />
      </Screen>
    </OwnerFrame>
  );
}
