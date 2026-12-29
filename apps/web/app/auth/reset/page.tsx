import type { Metadata } from "next";
import Link from "next/link";

import { OwnerFrame } from "@/components/owner/frame";
import { Screen } from "@/components/owner/screen";
import { ResetForm } from "@/components/password-forms";

// The address holds a one-time code, so no other site should see it.
export const metadata: Metadata = { referrer: "no-referrer" };

export default async function ResetPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  return (
    <OwnerFrame trade="sell">
      <Screen
        back="/auth/sign-in"
        label="OwnerPilot"
        title="Choose a new password"
        trade="sell"
      >
        {typeof token === "string" ? (
          <ResetForm token={token} />
        ) : (
          <div className="op-card flex flex-col gap-3">
            <p>This link is too old or was already used.</p>
            <Link className="op-button" href="/auth/forgot">
              Get a new link
            </Link>
          </div>
        )}
      </Screen>
    </OwnerFrame>
  );
}
