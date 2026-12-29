import { browserApi } from "@/lib/browser-api";

export class SaveError extends Error {}

/** Saves something, as JSON or as a form with a file, or throws a SaveError whose message can be shown as it is. */
export async function saveWork<T>(
  path: string,
  body: unknown,
  method: "POST" | "DELETE" = "POST",
): Promise<T> {
  const isForm = body instanceof FormData;
  const response = await browserApi(`/api/work${path}`, {
    method,
    headers: isForm ? undefined : { "Content-Type": "application/json" },
    body:
      method === "DELETE" ? undefined : isForm ? body : JSON.stringify(body),
  });
  if (response.ok) return (await response.json()) as T;
  const answer = (await response.json().catch(() => null)) as {
    detail?: unknown;
  } | null;
  throw new SaveError(
    response.status < 500 && typeof answer?.detail === "string"
      ? answer.detail
      : response.status === 422
        ? "Not saved. Please check what you typed and try again."
        : "Not saved. Check your connection and try again.",
  );
}

export function errorText(error: unknown) {
  return error instanceof SaveError
    ? error.message
    : "Something went wrong. Please try again.";
}
