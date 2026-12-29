import { cache } from "react";
import { notFound, redirect } from "next/navigation";

import type {
  Customer,
  Job,
  PaidPart,
  PricedProduct,
  Profile,
  Review,
  Span,
  Summary,
  Template,
  Trip,
} from "@ownerpilot/contracts";

import { serverApi } from "@/lib/server-api";
import { requireUser } from "@/lib/session";

/** Reads one thing from the work API for the signed-in person. */
export async function loadWork<T>(path: string): Promise<T | null> {
  const user = await requireUser();
  const response = await serverApi(user)(`/api/work${path}`);
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`/api/work${path} answered ${response.status}.`);
  }
  return (await response.json()) as T;
}

export const loadProfile = cache(() => loadWork<Profile>("/profile"));

/** The signed-in person's profile. Sends new people to the setup questions. */
export async function requireProfile() {
  const profile = await loadProfile();
  if (!profile) redirect("/start");
  return profile;
}

/** The same, for a screen that some plans do not have. */
export async function requirePart(part: PaidPart) {
  const profile = await requireProfile();
  if (profile.locked.includes(part)) redirect(`/plan?for=${part}`);
  return profile;
}

const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

export async function requireJob(id: string) {
  const job = isId(id) ? await loadWork<Job>(`/jobs/${id}`) : null;
  return job ?? notFound();
}

export async function requireCustomer(id: string) {
  const customer = isId(id)
    ? await loadWork<Customer>(`/customers/${id}`)
    : null;
  return customer ?? notFound();
}

export async function requireTemplate(id: string) {
  const template = isId(id)
    ? await loadWork<Template>(`/templates/${id}`)
    : null;
  return template ?? notFound();
}

export async function requireTrip(id: string) {
  const trip = isId(id) ? await loadWork<Trip>(`/trips/${id}`) : null;
  return trip ?? notFound();
}

export async function requireProduct(id: string) {
  const product = isId(id)
    ? await loadWork<PricedProduct>(`/products/${id}`)
    : null;
  return product ?? notFound();
}

/** Lists are empty, not missing, when there is nothing yet. */
export async function loadList<T>(path: string) {
  return (await loadWork<T[]>(path)) ?? [];
}

/** How the week or month with this day in it went. */
export async function loadSummary(span: Span, day: string) {
  const summary = await loadWork<Summary>(`/summary/${span}/${day}`);
  return summary ?? notFound();
}

export async function loadJobReview(jobId: string) {
  return (await loadList<Review>("/reviews")).find(
    (review) => review.jobId === jobId,
  );
}

export async function loadJobTrips(jobId: string) {
  return (await loadList<Trip>("/trips")).filter(
    (trip) => trip.jobId === jobId,
  );
}
