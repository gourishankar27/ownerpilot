import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { sumCents, type Job, type Photo } from "@ownerpilot/contracts";

import { money } from "@/lib/owner/money";
import { photoUrl, receiptsOf } from "@/lib/owner/photos";

/** A private photo. It comes with the sign-in, so Next.js cannot resize it. */
export function Picture({
  jobId,
  photo,
  alt,
  small = false,
  className = "",
}: {
  jobId: string;
  photo: Photo;
  alt: string;
  small?: boolean;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={alt}
      className={`rounded-2xl bg-[var(--op-tint)] ${className}`}
      height={photo.height}
      loading="lazy"
      src={photoUrl(jobId, photo, small)}
      width={photo.width}
    />
  );
}

/** Small squares that open the whole photo. */
export function PhotoGrid({ job, kind }: { job: Job; kind: Photo["kind"] }) {
  const photos = job.photos.filter((photo) => photo.kind === kind);
  if (!photos.length) return null;
  return (
    <ul className="grid grid-cols-3 gap-2">
      {photos.map((photo, index) => (
        <li key={photo.id}>
          <Link href={`/jobs/${job.id}/photos/${photo.id}`}>
            <Picture
              alt={`${kind === "before" ? "Before" : "After"}, photo ${index + 1}`}
              className="aspect-square w-full object-cover"
              jobId={job.id}
              photo={photo}
              small
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ReceiptList({ job }: { job: Job }) {
  const receipts = receiptsOf(job);
  if (!receipts.length) return null;
  return (
    <>
      <ul>
        {receipts.map((photo) => (
          <li key={photo.id} className="op-line">
            <Link
              className="op-row min-h-[70px] py-2"
              href={`/jobs/${job.id}/photos/${photo.id}`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Picture
                  alt=""
                  className="size-14 flex-none object-cover"
                  jobId={job.id}
                  photo={photo}
                  small
                />
                <span className="min-w-0 font-bold break-words">
                  {photo.label || "Receipt"}
                </span>
              </span>
              <span className="flex flex-none items-center gap-1">
                {photo.cents ? (
                  <span className="op-num text-xl">{money(photo.cents)}</span>
                ) : (
                  <span className="text-[15px] font-bold text-[var(--op-dark)]">
                    Add amount
                  </span>
                )}
                <ChevronRight aria-hidden="true" size={20} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="op-row font-bold">
        Together <span>{money(sumCents(receipts))}</span>
      </p>
    </>
  );
}

/** What is on the job so far, and the way to add more. */
export function PhotosCard({ job }: { job: Job }) {
  const receipts = receiptsOf(job);
  const before = job.photos.find((photo) => photo.kind === "before");
  const after = job.photos.findLast((photo) => photo.kind === "after");
  const pair = [
    ["Before", before],
    ["After", after],
  ] as const;
  return (
    <section
      aria-label="Photos and receipts"
      className="op-card flex flex-col gap-2"
    >
      <h2 className="op-num text-xl">Photos and receipts</h2>
      {before || after ? (
        <div className="grid grid-cols-2 gap-2">
          {pair.map(([name, photo]) => (
            <figure key={name} className="flex flex-col gap-1">
              {photo ? (
                <Picture
                  alt={`The job, ${name.toLowerCase()}`}
                  className="aspect-square w-full object-cover"
                  jobId={job.id}
                  photo={photo}
                  small
                />
              ) : (
                <div className="op-quiet grid aspect-square place-items-center rounded-2xl bg-[var(--op-tint)] text-[15px]">
                  Not yet
                </div>
              )}
              <figcaption className="text-center font-bold">{name}</figcaption>
            </figure>
          ))}
        </div>
      ) : null}
      {receipts.length ? (
        <p className="op-row">
          {receipts.length} {receipts.length === 1 ? "receipt" : "receipts"}
          <b>{money(sumCents(receipts))}</b>
        </p>
      ) : null}
      {job.photos.length ? null : (
        <p>
          Snap your receipts as you buy, and the work before and after. Only you
          see them.
        </p>
      )}
      <Link className="op-link self-start" href={`/jobs/${job.id}/photos`}>
        {job.photos.length ? "See all or add more" : "Add photos"}
      </Link>
    </section>
  );
}
