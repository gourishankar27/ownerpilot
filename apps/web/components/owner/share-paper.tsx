"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import type { Job } from "@ownerpilot/contracts";

import { Problem } from "@/components/owner/screen";
import { browserApi } from "@/lib/browser-api";
import { errorText, saveWork } from "@/lib/owner/client";

/** Sends the PDF with the phone's own share sheet, or downloads it. */
export function SharePaper({
  jobId,
  kind,
  fileName,
  message,
  sent,
}: {
  jobId: string;
  kind: "quote" | "invoice";
  fileName: string;
  message: string;
  sent: boolean;
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // Ready before the tap: phones only open the share sheet right after one.
  useEffect(() => {
    let gone = false;
    void browserApi(`/api/work/jobs/${jobId}/${kind}/pdf`).then(
      async (response) => {
        const blob = response.ok ? await response.blob() : null;
        if (gone) return;
        if (blob) {
          setFile(new File([blob], fileName, { type: "application/pdf" }));
        } else setFailed(true);
      },
    );
    return () => {
      gone = true;
    };
  }, [jobId, kind, fileName]);

  async function markSent() {
    setProblem(null);
    try {
      await saveWork<Job>(`/jobs/${jobId}/${kind}/sent`, {});
      router.push(`/jobs/${jobId}`);
      router.refresh();
    } catch (error) {
      setProblem(errorText(error));
    }
  }

  async function share() {
    if (!file) return;
    setProblem(null);
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: message });
      } catch (error) {
        // Closing the share sheet is not a problem, and nothing was sent.
        if ((error as Error).name !== "AbortError") download(file);
        return;
      }
      await markSent();
      return;
    }
    download(file);
  }

  function download(ready: File) {
    const url = URL.createObjectURL(ready);
    const link = document.createElement("a");
    link.href = url;
    link.download = ready.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setDownloaded(true);
  }

  return (
    <div className="flex flex-col gap-3">
      {failed ? (
        <Problem>
          We could not make the PDF. Check your connection and open this page
          again.
        </Problem>
      ) : null}
      {downloaded ? (
        <p className="op-card font-semibold" role="status">
          The PDF is in your downloads. Send it to your customer, then tap “I
          sent it”.
        </p>
      ) : null}
      {problem ? <Problem>{problem}</Problem> : null}
      <button
        className="op-button"
        disabled={!file}
        onClick={share}
        type="button"
      >
        {file || failed ? `Share the ${kind}` : "Getting it ready..."}
      </button>
      {sent && !downloaded ? null : (
        <button
          className="op-link self-center"
          onClick={markSent}
          type="button"
        >
          I sent it
        </button>
      )}
    </div>
  );
}
