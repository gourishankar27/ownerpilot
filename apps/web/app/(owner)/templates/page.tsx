import Link from "next/link";

import type { Template } from "@ownerpilot/contracts";

import { OwnerNav } from "@/components/owner/nav";
import { Screen, Tip } from "@/components/owner/screen";
import { hoursText, money } from "@/lib/owner/money";
import { loadList, requireProfile } from "@/lib/owner/server";

export default async function TemplatesPage() {
  const profile = await requireProfile();
  const templates = await loadList<Template>("/templates");
  return (
    <Screen
      back="/jobs"
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      text="Work you do often, ready to go."
      title="Ready-made jobs"
      trade={profile.trade}
    >
      {templates.map((template) => (
        <section
          key={template.id}
          aria-label={template.title}
          className="op-card flex flex-col gap-3"
        >
          <div className="op-row items-start">
            <span className="min-w-0">
              <h2 className="op-num text-xl break-words">{template.title}</h2>
              <span className="op-quiet text-[15px]">
                About {hoursText(template.minutes)} of your time
              </span>
            </span>
            <span className="op-num flex-none text-xl">
              {money(template.priceCents)}
            </span>
          </div>
          <Link
            className="op-button op-button-plain"
            href={`/jobs/new?template=${template.id}`}
          >
            Start this job
          </Link>
          <Link
            aria-label={`Change ${template.title}`}
            className="op-link self-start"
            href={`/templates/${template.id}`}
          >
            Change it
          </Link>
        </section>
      ))}
      {templates.length ? null : (
        <Tip>
          Open any job and tap “Save as a ready-made job”. Next time, the costs,
          hours, quote and checklist are already filled in.
        </Tip>
      )}
      <Link
        className={`op-button ${templates.length ? "op-button-plain" : ""}`}
        href="/templates/new"
      >
        Make one now
      </Link>
    </Screen>
  );
}
