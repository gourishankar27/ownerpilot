"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Job, Profile, TaskInput } from "@ownerpilot/contracts";

import { LineList, linesFrom } from "@/components/owner/line-list";
import { ActionBar, Problem, Screen } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";

export function ChecklistForm({
  profile,
  job,
  usual,
}: {
  profile: Profile;
  job: Job;
  /** Lines to begin with when the job has no list yet. */
  usual: string[];
}) {
  const router = useRouter();
  const [lines, setLines] = useState(() =>
    linesFrom(job.tasks.length ? job.tasks.map((task) => task.label) : usual),
  );
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    // A line's id is its place in the list it started from.
    const tasks: TaskInput[] = lines
      .filter((line) => line.text.trim())
      .map((line) => ({
        id: job.tasks[line.id]?.id ?? null,
        label: line.text.trim(),
      }));
    setSaving(true);
    setProblem(null);
    try {
      await saveWork<Job>(`/jobs/${job.id}/checklist`, { tasks });
      router.replace(`/jobs/${job.id}`);
      router.refresh();
    } catch (error) {
      setProblem(errorText(error));
      setSaving(false);
    }
  }

  return (
    <form className="flex flex-1 flex-col" onSubmit={save}>
      <Screen
        back={`/jobs/${job.id}`}
        footer={
          <ActionBar>
            <button className="op-button" disabled={saving} type="submit">
              {saving ? "Saving..." : "Save the list"}
            </button>
          </ActionBar>
        }
        label={profile.businessName}
        text="What to bring, do and not forget. Only you see it."
        title="Your checklist"
        trade={profile.trade}
      >
        <LineList
          hint={
            job.tasks.length
              ? undefined
              : "We put in a few to start with. Make it yours."
          }
          lines={lines}
          name="Checklist"
          onChange={setLines}
          title={job.title}
        />
        {problem ? <Problem>{problem}</Problem> : null}
      </Screen>
    </form>
  );
}
