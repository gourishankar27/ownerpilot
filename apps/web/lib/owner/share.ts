import { useEffect, useState } from "react";

import { browserApi } from "@/lib/browser-api";

/** A PDF to send with the phone's own share sheet, or to download without one. */
export function useSharedPdf(path: string, fileName: string, message: string) {
  const [file, setFile] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  // Ready before the tap: phones only open the share sheet right after one.
  useEffect(() => {
    let gone = false;
    void browserApi(`/api/work${path}`).then(async (response) => {
      const blob = response.ok ? await response.blob() : null;
      if (gone) return;
      if (blob) {
        setFile(new File([blob], fileName, { type: "application/pdf" }));
      } else setFailed(true);
    });
    return () => {
      gone = true;
    };
  }, [path, fileName]);

  function download(ready: File) {
    const url = URL.createObjectURL(ready);
    const link = document.createElement("a");
    link.href = url;
    link.download = ready.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setDownloaded(true);
  }

  /** True when it was sent with the share sheet. */
  async function share() {
    if (!file) return false;
    if (!navigator.canShare?.({ files: [file] })) {
      download(file);
      return false;
    }
    try {
      await navigator.share({ files: [file], text: message });
      return true;
    } catch (error) {
      // Closing the share sheet is not a problem, and nothing was sent.
      if ((error as Error).name !== "AbortError") download(file);
      return false;
    }
  }

  return { ready: file !== null, failed, downloaded, share };
}
