import { notFound } from "next/navigation";

import { DeleteButton } from "@/components/owner/delete-button";
import { Picture } from "@/components/owner/photos";
import { ReceiptForm } from "@/components/owner/receipt-form";
import { Screen } from "@/components/owner/screen";
import { requireJob, requireProfile } from "@/lib/owner/server";

const titles = { receipt: "Receipt", before: "Before", after: "After" };

export default async function PhotoPage({
  params,
}: {
  params: Promise<{ id: string; photo: string }>;
}) {
  const profile = await requireProfile();
  const { id, photo: photoId } = await params;
  const job = await requireJob(id);
  const photo = job.photos.find((item) => item.id === photoId) ?? notFound();
  const page = `/jobs/${job.id}/photos`;
  return (
    <Screen
      back={page}
      label={profile.businessName}
      text={job.title}
      title={titles[photo.kind]}
      trade={profile.trade}
    >
      {photo.kind === "receipt" ? (
        <ReceiptForm job={job} photo={photo} />
      ) : null}
      <div className="op-card p-2.5">
        <Picture
          alt={`${titles[photo.kind]} photo for ${job.title}`}
          className="h-auto w-full"
          jobId={job.id}
          photo={photo}
        />
      </div>
      <DeleteButton
        next={page}
        path={`${page}/${photo.id}`}
        question="Delete this photo? This cannot be undone."
        what="photo"
      />
    </Screen>
  );
}
