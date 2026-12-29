"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";

import type { Job, Task } from "@ownerpilot/contracts";

import { Problem } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";

/** The job's list, ticked off with a tap. */
export function Checklist({ jobId, tasks }: { jobId: string; tasks: Task[] }) {
  const router = useRouter();
  // Ticks that are still being saved show right away.
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const isDone = (task: Task) => saving[task.id] ?? task.done;
  const count = tasks.filter(isDone).length;
  const page = `/jobs/${jobId}/checklist`;

  async function tick(task: Task, done: boolean) {
    setSaving((now) => ({ ...now, [task.id]: done }));
    setProblem(null);
    try {
      await saveWork<Job>(`${page}/${task.id}`, { done });
      router.refresh();
    } catch (error) {
      setSaving((now) => ({ ...now, [task.id]: task.done }));
      setProblem(errorText(error));
    }
  }

  return (
    <section
      aria-label="Checklist"
      className="op-card flex flex-col gap-1 pb-2"
    >
      <div className="op-row">
        <h2 className="op-num text-xl">Checklist</h2>
        <span className="op-quiet text-[15px] font-bold" role="status">
          {count === tasks.length
            ? "All done"
            : `${count} of ${tasks.length} done`}
        </span>
      </div>
      <ul>
        {tasks.map((task) => (
          <li key={task.id} className="op-line">
            <label className="flex min-h-[54px] cursor-pointer items-center gap-3 py-2">
              <input
                checked={isDone(task)}
                className="peer sr-only"
                onChange={(event) => tick(task, event.target.checked)}
                type="checkbox"
              />
              <span
                aria-hidden="true"
                className="grid size-7 flex-none place-items-center rounded-lg border-2 border-[#17181c] text-transparent peer-checked:border-[var(--op-main)] peer-checked:bg-[var(--op-main)] peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#17181c]"
              >
                <Check size={18} strokeWidth={3.5} />
              </span>
              <span className="min-w-0 break-words peer-checked:text-[#55585f] peer-checked:line-through">
                {task.label}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {problem ? <Problem>{problem}</Problem> : null}
      <Link className="op-link self-start" href={page}>
        Change the list
      </Link>
    </section>
  );
}
