import { redirect } from "next/navigation";
import Link from "next/link";

import { OwnerFrame } from "@/components/owner/frame";
import { Screen } from "@/components/owner/screen";

/** The link in the "confirm your email" email ends here, already signed in. */
export default async function ConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (!(await searchParams).error) redirect("/home");
  return (
    <OwnerFrame trade="sell">
      <Screen
        back="/auth/sign-in"
        label="OwnerPilot"
        title="Get a new link"
        trade="sell"
      >
        <div className="op-card flex flex-col gap-3">
          <p>This link is too old. Sign in, and we email you a new one.</p>
          <Link className="op-button" href="/auth/sign-in">
            Sign in
          </Link>
        </div>
      </Screen>
    </OwnerFrame>
  );
}
