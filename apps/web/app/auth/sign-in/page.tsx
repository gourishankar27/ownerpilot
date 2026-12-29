import Link from "next/link";

import { AuthForm } from "@/components/auth-form";
import { OwnerFrame } from "@/components/owner/frame";
import { Screen } from "@/components/owner/screen";

export default function SignInPage() {
  return (
    <OwnerFrame trade="sell">
      <Screen
        back="/"
        label="OwnerPilot"
        text="Sign in to see your jobs and your money."
        title="Welcome back"
        trade="sell"
      >
        <div className="op-card">
          <AuthForm mode="sign-in" />
        </div>
        <p className="px-1">
          <Link className="op-link" href="/auth/forgot">
            Forgot your password?
          </Link>
        </p>
        <p className="px-1">
          New here?{" "}
          <Link className="op-link" href="/auth/sign-up">
            Create an account
          </Link>
        </p>
      </Screen>
    </OwnerFrame>
  );
}
