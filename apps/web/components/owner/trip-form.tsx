"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Profile, Trip, TripInput } from "@ownerpilot/contracts";

import { ActionBar, Problem, Screen } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";
import { milesText, toTenths } from "@/lib/owner/miles";

export function TripForm({
  profile,
  jobs,
  jobId = "",
  trip,
  today,
  back,
  children,
}: {
  profile: Profile;
  jobs: { id: string; title: string }[];
  jobId?: string;
  trip?: Trip;
  today: string;
  /** Where to go back to, also after saving. */
  back: string;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const [miles, setMiles] = useState(trip ? String(trip.tenths / 10) : "");
  const [both, setBoth] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const oneWay = toTenths(miles);
  const tenths = oneWay && (both ? oneWay * 2 : oneWay);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!tenths || tenths > 100_000) {
      setProblem("Type how many miles you drove, such as 12 or 12.5.");
      return;
    }
    const body: TripInput = {
      jobId: String(form.get("job") ?? "") || null,
      drivenOn: String(form.get("drivenOn")),
      tenths,
      label: String(form.get("label")),
    };
    setSaving(true);
    setProblem(null);
    try {
      await saveWork<Trip>(trip ? `/trips/${trip.id}` : "/trips", body);
      router.replace(back);
      router.refresh();
    } catch (error) {
      setProblem(errorText(error));
      setSaving(false);
    }
  }

  return (
    <form className="flex flex-1 flex-col" onSubmit={save}>
      <Screen
        back={back}
        footer={
          <ActionBar>
            <button className="op-button" disabled={saving} type="submit">
              {saving
                ? "Saving..."
                : tenths
                  ? `Save ${milesText(tenths)}`
                  : "Save"}
            </button>
          </ActionBar>
        }
        label={profile.businessName}
        text="Your maps app or the car’s trip counter can tell you."
        title={trip ? "Change this drive" : "How far did you drive?"}
        trade={profile.trade}
      >
        <div className="op-card flex flex-col gap-3">
          <label className="flex flex-col gap-2 font-semibold">
            Miles
            <input
              className="op-input text-2xl"
              inputMode="decimal"
              onChange={(event) => setMiles(event.target.value)}
              placeholder="0"
              value={miles}
            />
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
            <input
              checked={both}
              className="size-6 flex-none accent-[var(--op-main)]"
              onChange={(event) => setBoth(event.target.checked)}
              type="checkbox"
            />
            Count the same miles back
          </label>
        </div>
        <div className="op-card flex flex-col gap-4">
          <label className="flex flex-col gap-2 font-semibold">
            Where to, and why?
            <input
              className="op-input"
              defaultValue={trip?.label}
              maxLength={200}
              name="label"
              placeholder="For example, supply store"
            />
          </label>
          <label className="flex flex-col gap-2 font-semibold">
            Day
            <input
              className="op-input"
              defaultValue={trip?.drivenOn ?? today}
              max={today}
              name="drivenOn"
              required
              type="date"
            />
          </label>
          {jobs.length ? (
            <label className="flex flex-col gap-2 font-semibold">
              Which job?
              <select
                className="op-input"
                defaultValue={trip?.jobId ?? jobId}
                name="job"
              >
                <option value="">No job, just business</option>
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
        {problem ? <Problem>{problem}</Problem> : null}
        {children}
      </Screen>
    </form>
  );
}
