"use client";

import { useEffect, useRef, useState } from "react";

import { Problem } from "@/components/owner/screen";
import { useSharedFile } from "@/lib/owner/share";

/** The picture of a year, exactly as it will be sent. */
export function ShareYearCard({ year }: { year: number }) {
  const [made, setMade] = useState(false);
  const path = `/api/year-card/${year}${made ? "?made=1" : ""}`;
  return (
    <>
      <SharedPicture key={path} path={path} year={year} />
      <label className="op-card flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
        <input
          checked={made}
          className="size-6 flex-none accent-[var(--op-main)]"
          onChange={(event) => setMade(event.target.checked)}
          type="checkbox"
        />
        Also show what I made
      </label>
    </>
  );
}

function SharedPicture({ path, year }: { path: string; year: number }) {
  const { file, ready, failed, downloaded, share } = useSharedFile(
    path,
    `My-${year}.png`,
    `My ${year} in work`,
  );
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!file || !image.current) return;
    const url = URL.createObjectURL(file);
    image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <section className="op-card flex flex-col gap-3">
      <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-[var(--op-tint)]">
        {file ? (
          // A picture made for this person: nothing for the image service to resize.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt={`Your ${year} as a picture`}
            className="w-full"
            ref={image}
          />
        ) : null}
      </div>
      <button
        className="op-button"
        disabled={!ready}
        onClick={share}
        type="button"
      >
        {ready || failed ? "Share this picture" : "Drawing it..."}
      </button>
      {failed ? (
        <Problem>
          We could not draw it. Check your connection and open this page again.
        </Problem>
      ) : null}
      {downloaded ? (
        <p className="font-semibold" role="status">
          The picture is in your downloads.
        </p>
      ) : null}
    </section>
  );
}
