import Link from "next/link";

import { AuthForm } from "@/components/auth-form";
import { OwnerFrame } from "@/components/owner/frame";
import { Screen } from "@/components/owner/screen";

export default function SignUpPage() {
  return (
    <OwnerFrame trade="sell">
      <Screen
        back="/"
        label="OwnerPilot"
        text="Three quick questions after this, and you are ready."
        title="Create your account"
        trade="sell"
      >
        <div className="op-card">
          <AuthForm mode="sign-up" />
        </div>
        <p className="px-1">
          Read{" "}
          <Link className="op-link" href="/privacy">
            how we handle your data
          </Link>
          .
        </p>
        <p className="px-1">
          Already have an account?{" "}
          <Link className="op-link" href="/auth/sign-in">
            Sign in
          </Link>
        </p>
      </Screen>
    </OwnerFrame>
  );
}
