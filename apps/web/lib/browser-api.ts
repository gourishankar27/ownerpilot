/** Call the business API from the browser, through the signed-in web session. */
export async function browserApi(path: string, init?: RequestInit) {
  const response = await fetch(path.replace(/^\/api\//, "/api/operations/"), {
    ...init,
    cache: "no-store",
  });
  // The session ended while the page was open.
  if (response.status === 401) window.location.assign("/auth/sign-in");
  return response;
}
