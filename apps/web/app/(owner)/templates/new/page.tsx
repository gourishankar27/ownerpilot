import { TemplateForm } from "@/components/owner/template-form";
import { startFromJob } from "@/lib/owner/repeat";
import { requireJob, requireProfile } from "@/lib/owner/server";
import { starters } from "@/lib/owner/starters";

/** A new ready-made job, filled in from `job` when it is given. */
export default async function NewTemplatePage({
  searchParams,
}: {
  searchParams: Promise<{ job?: string }>;
}) {
  const profile = await requireProfile();
  const { job: id } = await searchParams;
  const job = id ? await requireJob(id) : null;
  const starter = starters[profile.trade];
  return (
    <TemplateForm
      back={job ? `/jobs/${job.id}` : "/templates"}
      profile={profile}
      start={
        job
          ? startFromJob(job, starter.includes)
          : {
              title: "",
              costs: starter.costs.map((label) => ({ label, cents: 0 })),
              minutes: starter.minutes,
              priceCents: 0,
              includes: starter.includes,
              checklist: starter.checklist,
            }
      }
    />
  );
}
