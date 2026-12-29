import type { Cost, Job, Photo } from "@ownerpilot/contracts";

import { SaveError, saveWork } from "@/lib/owner/client";

const LONGEST = 1600;
const MAX_BYTES = 15 * 1024 * 1024;

/** The address of a photo, which only opens for its signed-in owner. */
export function photoUrl(jobId: string, photo: Photo, small = false) {
  return `/api/operations/work/jobs/${jobId}/photos/${photo.id}${small ? "/small" : ""}`;
}

/** Makes a photo smaller on the phone, so that it sends fast and uses less data. */
async function shrink(file: File): Promise<Blob> {
  try {
    const picture = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });
    const scale = Math.min(
      1,
      LONGEST / Math.max(picture.width, picture.height),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    const paper = canvas.getContext("2d")!;
    paper.fillStyle = "#fff";
    paper.fillRect(0, 0, canvas.width, canvas.height);
    paper.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();
    const small = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, "image/jpeg", 0.85),
    );
    return small ?? file;
  } catch {
    // This browser cannot open it. The server tries, or explains what is wrong.
    return file;
  }
}

/** Sends one photo and returns the job with it. */
export async function sendPhoto(
  jobId: string,
  kind: Photo["kind"],
  file: File,
) {
  const photo = await shrink(file);
  if (photo.size > MAX_BYTES) throw new SaveError("That photo is too large.");
  const form = new FormData();
  form.set("kind", kind);
  form.set("photo", photo, "photo");
  return saveWork<Job>(`/jobs/${jobId}/photos`, form);
}

export const receiptsOf = (job: Job) =>
  job.photos.filter((photo) => photo.kind === "receipt");

/** The planned costs, with what the receipts say for each one that has any. */
export function costsWithReceipts(job: Job): Cost[] {
  const sums = new Map<string, number>();
  for (const { label, cents } of receiptsOf(job)) {
    const name = label || "Other cost";
    if (cents) sums.set(name, (sums.get(name) ?? 0) + cents);
  }
  const planned = job.costs.map(({ label, cents }) => {
    const spent = sums.get(label);
    sums.delete(label);
    return { label, cents: spent ?? cents };
  });
  return [...planned, ...[...sums].map(([label, cents]) => ({ label, cents }))];
}
