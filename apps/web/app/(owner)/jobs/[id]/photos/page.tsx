import Link from "next/link";

import { PhotoPicker } from "@/components/owner/photo-picker";
import { PhotoGrid, ReceiptList } from "@/components/owner/photos";
import { Screen } from "@/components/owner/screen";
import { requireJob, requireProfile } from "@/lib/owner/server";

export default async function PhotosPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const job = await requireJob((await params).id);
  const locked = profile.locked.includes("photos");
  return (
    <Screen
      back={`/jobs/${job.id}`}
      label={profile.businessName}
      text="Only you can open these. We remove where they were taken."
      title="Photos and receipts"
      trade={profile.trade}
    >
      {locked ? (
        <Link className="op-card block" href="/plan?for=photos">
          <b className="block">New photos are not in the free plan</b>
          You can still open the ones you have.
        </Link>
      ) : null}
      <section aria-label="Receipts" className="op-card flex flex-col gap-3">
        <h2 className="op-num text-xl">Receipts</h2>
        <ReceiptList job={job} />
        {locked ? null : (
          <PhotoPicker jobId={job.id} kind="receipt" name="receipt" />
        )}
      </section>
      <section aria-label="Before" className="op-card flex flex-col gap-3">
        <h2 className="op-num text-xl">Before</h2>
        <PhotoGrid job={job} kind="before" />
        {locked ? null : (
          <PhotoPicker jobId={job.id} kind="before" name="before the work" />
        )}
      </section>
      <section aria-label="After" className="op-card flex flex-col gap-3">
        <h2 className="op-num text-xl">After</h2>
        <PhotoGrid job={job} kind="after" />
        {locked ? null : (
          <PhotoPicker jobId={job.id} kind="after" name="after the work" />
        )}
      </section>
    </Screen>
  );
}
