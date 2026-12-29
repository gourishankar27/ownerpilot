"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Job } from "@ownerpilot/contracts";

import { Problem } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";
import { useSharedFile } from "@/lib/owner/share";

/** The year as a PDF, for the person or their tax pro. */
export function ShareYear({ year }: { year: string }) {
  const { ready, failed, downloaded, share } = useSharedFile(
    `/api/work/summary/year/${year}/pdf`,
    `Year-${year}.pdf`,
    `My ${year} summary`,
  );
  return (
    <>
      <button
        className="op-button"
        disabled={!ready}
        onClick={share}
        type="button"
      >
        {ready || failed ? "Share the PDF" : "Getting it ready..."}
      </button>
      {failed ? (
        <Problem>
          We could not make the PDF. Check your connection and open this page
          again.
        </Problem>
      ) : null}
      {downloaded ? (
        <p className="font-semibold" role="status">
          The PDF is in your downloads.
        </p>
      ) : null}
    </>
  );
}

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
  const { ready, failed, downloaded, share } = useSharedFile(
    `/api/work/jobs/${jobId}/${kind}/pdf`,
    fileName,
    message,
  );
  const [problem, setProblem] = useState<string | null>(null);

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
        disabled={!ready}
        onClick={async () => {
          setProblem(null);
          if (await share()) await markSent();
        }}
        type="button"
      >
        {ready || failed ? `Share the ${kind}` : "Getting it ready..."}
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
