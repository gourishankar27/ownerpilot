import Link from "next/link";

import { OwnerNav } from "@/components/owner/nav";
import { Screen, Tip } from "@/components/owner/screen";
import { money } from "@/lib/owner/money";
import { requireProfile } from "@/lib/owner/server";

export default async function HomePage() {
  const profile = await requireProfile();
  return (
    <Screen
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      title="Hi there! You’re all set up."
      trade={profile.trade}
    >
      <div className="op-card flex flex-col gap-1">
        <p className="font-semibold">Your goal for each hour</p>
        <p className="op-num text-4xl">{money(profile.hourlyCents)}</p>
        <Link className="op-link self-start" href="/start">
          Change my answers
        </Link>
      </div>
      <Tip>
        OwnerPilot helps you know what to charge, and what you really made.
      </Tip>
    </Screen>
  );
}
