import Link from "next/link";

import { OwnerFrame } from "@/components/owner/frame";
import { Screen } from "@/components/owner/screen";
import { ForgotForm } from "@/components/password-forms";
import { appEnv } from "@/lib/env";
import { serverApi } from "@/lib/server-api";

export const dynamic = "force-dynamic";

/** Whether this server can send email at all. */
async function canEmail() {
  const response = await serverApi({ id: "web-server" })("/api/account/mail");
  if (!response.ok) throw new Error("The mail settings could not be read.");
  return ((await response.json()) as { ready: boolean }).ready;
}

export default async function ForgotPage() {
  return (
    <OwnerFrame trade="sell">
      <Screen
        back="/auth/sign-in"
        label="OwnerPilot"
        text="We email you a link to choose a new one."
        title="Forgot your password?"
        trade="sell"
      >
        {(await canEmail()) ? (
          <ForgotForm />
        ) : (
          <p className="op-card">
            Password emails are not set up on this server yet.
            {appEnv.supportEmail ? (
              <>
                {" "}
                Write to{" "}
                <a className="op-link" href={`mailto:${appEnv.supportEmail}`}>
                  {appEnv.supportEmail}
                </a>{" "}
                for help.
              </>
            ) : null}
          </p>
        )}
        <Link className="op-link self-start" href="/auth/sign-in">
          Back to sign in
        </Link>
      </Screen>
    </OwnerFrame>
  );
}
