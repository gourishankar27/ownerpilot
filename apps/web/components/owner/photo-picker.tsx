"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Images } from "lucide-react";

import type { Job, Photo } from "@ownerpilot/contracts";

import { Problem } from "@/components/owner/screen";
import { errorText } from "@/lib/owner/client";
import { receiptsOf, sendPhoto } from "@/lib/owner/photos";

/** Takes a new photo or picks some from the phone, and saves them right away. */
export function PhotoPicker({
  jobId,
  kind,
  name,
}: {
  jobId: string;
  kind: Photo["kind"];
  /** What is added, such as "receipt". */
  name: string;
}) {
  const router = useRouter();
  const [left, setLeft] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);

  async function add(files: File[]) {
    let job: Job | null = null;
    setProblem(null);
    try {
      for (const [index, file] of files.entries()) {
        setLeft(files.length - index);
        job = await sendPhoto(jobId, kind, file);
      }
    } catch (error) {
      setProblem(errorText(error));
    }
    setLeft(0);
    if (!job) return;
    // A single receipt goes straight to "How much was it?".
    const receipt = receiptsOf(job).at(-1);
    if (kind === "receipt" && files.length === 1 && receipt)
      router.push(`/jobs/${jobId}/photos/${receipt.id}`);
    router.refresh();
  }

  const ways = [
    { text: "Take a photo", Icon: Camera, camera: true },
    { text: "Choose photos", Icon: Images, camera: false },
  ];
  return (
    <>
      {left ? (
        <p className="py-3 font-bold" role="status">
          Saving {left === 1 ? "your photo" : `${left} photos`}...
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {ways.map(({ text, Icon, camera }) => (
            <label
              key={text}
              className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[var(--op-tint)] px-2 text-center text-[15px] font-bold text-[var(--op-dark)] focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-[#17181c]"
            >
              <Icon
                aria-hidden="true"
                className="flex-none"
                size={20}
                strokeWidth={2.4}
              />
              {text}
              <input
                accept="image/*"
                aria-label={`${text}: ${name}`}
                capture={camera ? "environment" : undefined}
                className="sr-only"
                multiple={!camera}
                onChange={(event) => {
                  const files = [...(event.target.files ?? [])];
                  event.target.value = "";
                  if (files.length) void add(files);
                }}
                type="file"
              />
            </label>
          ))}
        </div>
      )}
      {problem ? <Problem>{problem}</Problem> : null}
    </>
  );
}
