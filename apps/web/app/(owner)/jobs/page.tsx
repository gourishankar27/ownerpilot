import Link from "next/link";

import type { Job } from "@ownerpilot/contracts";

import { JobTools } from "@/components/owner/job-tools";
import { OwnerNav } from "@/components/owner/nav";
import { SampleButton } from "@/components/owner/sample-button";
import { Screen } from "@/components/owner/screen";
import { WorkList } from "@/components/owner/work-list";
import { jobItem } from "@/lib/owner/items";
import { loadList, requireProfile } from "@/lib/owner/server";

export default async function JobsPage() {
  const profile = await requireProfile();
  const jobs = await loadList<Job>("/jobs");
  return (
    <Screen
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      text={jobs.length ? undefined : "Every job you price is kept here."}
      title="Your jobs"
      trade={profile.trade}
    >
      <JobTools />
      {jobs.length ? <WorkList items={jobs.map(jobItem)} /> : null}
      <Link className="op-button" href="/jobs/new">
        Price a new job
      </Link>
      <Link className="op-button op-button-plain" href="/jobs/check">
        Should I take this job?
      </Link>
      {jobs.length ? null : <SampleButton profile={profile} />}
      <Link className="op-link self-center" href="/jobs/past">
        Add a job you did before
      </Link>
    </Screen>
  );
}
