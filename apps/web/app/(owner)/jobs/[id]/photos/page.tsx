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
  return (
    <Screen
      back={`/jobs/${job.id}`}
      label={profile.businessName}
      text="Only you can open these. We remove where they were taken."
      title="Photos and receipts"
      trade={profile.trade}
    >
      <section aria-label="Receipts" className="op-card flex flex-col gap-3">
        <h2 className="op-num text-xl">Receipts</h2>
        <ReceiptList job={job} />
        <PhotoPicker jobId={job.id} kind="receipt" name="receipt" />
      </section>
      <section aria-label="Before" className="op-card flex flex-col gap-3">
        <h2 className="op-num text-xl">Before</h2>
        <PhotoGrid job={job} kind="before" />
        <PhotoPicker jobId={job.id} kind="before" name="before the work" />
      </section>
      <section aria-label="After" className="op-card flex flex-col gap-3">
        <h2 className="op-num text-xl">After</h2>
        <PhotoGrid job={job} kind="after" />
        <PhotoPicker jobId={job.id} kind="after" name="after the work" />
      </section>
    </Screen>
  );
}
