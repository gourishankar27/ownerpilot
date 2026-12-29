import type { Job, TemplateInput } from "@ownerpilot/contracts";

/** A new job like an earlier one. Real costs and hours count more than guesses. */
export function startFromJob(job: Job, usualIncludes: string[]): TemplateInput {
  const { costs, minutes } = job.result ?? job;
  return {
    title: job.title,
    costs,
    minutes,
    priceCents: job.priceCents,
    includes: job.quote || job.includes.length ? job.includes : usualIncludes,
    checklist: job.tasks.map((task) => task.label),
  };
}
