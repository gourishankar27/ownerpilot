/** Call the business API from the browser, through the signed-in web session. */
export async function browserApi(path: string, init?: RequestInit) {
  let response: Response;
  try {
    response = await fetch(path.replace(/^\/api\//, "/api/operations/"), {
      ...init,
      cache: "no-store",
    });
  } catch {
    // Offline or the server is unreachable: callers handle it like any failed answer.
    return Response.json(
      { detail: "No connection. Check your internet and try again." },
      { status: 503 },
    );
  }
  // The session ended while the page was open.
  if (response.status === 401) window.location.assign("/auth/sign-in");
  return response;
}
