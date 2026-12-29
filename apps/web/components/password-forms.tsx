"use client";

import { useState } from "react";
import Link from "next/link";

import { Problem } from "@/components/owner/screen";
import { authClient } from "@/lib/auth-client";

const tryAgain = "That did not work. Please try again.";

/** Asks for a link to choose a new password. */
export function ForgotForm() {
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  if (sentTo) {
    return (
      <div className="op-card flex flex-col gap-2" role="status">
        <h2 className="op-num text-xl">Check your email</h2>
        <p>
          If <b className="break-all">{sentTo}</b> has an account, a link is on
          its way. It works for one hour. Look in your spam folder too.
        </p>
      </div>
    );
  }
  return (
    <form
      className="op-card flex flex-col gap-4"
      method="post"
      onSubmit={async (event) => {
        event.preventDefault();
        const email = String(new FormData(event.currentTarget).get("email"));
        setBusy(true);
        setProblem(null);
        const { error } = await authClient.requestPasswordReset({
          email,
          redirectTo: "/auth/reset",
        });
        setBusy(false);
        if (error) setProblem(error.message ?? tryAgain);
        else setSentTo(email);
      }}
    >
      <label className="flex flex-col gap-2 font-semibold">
        Your email
        <input
          autoComplete="email"
          className="op-input"
          name="email"
          required
          type="email"
        />
      </label>
      {problem ? <Problem>{problem}</Problem> : null}
      <button className="op-button" disabled={busy} type="submit">
        {busy ? "One moment..." : "Send me a link"}
      </button>
    </form>
  );
}

/** Sets a new password with the link from the email. */
export function ResetForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (done) {
    return (
      <div className="op-card flex flex-col gap-3" role="status">
        <h2 className="op-num text-xl">Your new password is saved</h2>
        <p>You are signed out everywhere. Sign in with the new one.</p>
        <Link className="op-button" href="/auth/sign-in">
          Sign in
        </Link>
      </div>
    );
  }
  return (
    <form
      className="op-card flex flex-col gap-4"
      method="post"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setProblem(null);
        const { error } = await authClient.resetPassword({
          newPassword: String(
            new FormData(event.currentTarget).get("password"),
          ),
          token,
        });
        setBusy(false);
        if (error) setProblem(error.message ?? tryAgain);
        else setDone(true);
      }}
    >
      <label className="flex flex-col gap-2 font-semibold">
        New password
        <input
          autoComplete="new-password"
          className="op-input"
          minLength={8}
          name="password"
          placeholder="At least 8 characters"
          required
          type="password"
        />
      </label>
      {problem ? <Problem>{problem}</Problem> : null}
      <button className="op-button" disabled={busy} type="submit">
        {busy ? "One moment..." : "Save my new password"}
      </button>
    </form>
  );
}

/** Deletes the account after the password is typed once more. */
export function DeleteAccountForm() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <form
      className="op-card flex flex-col gap-4"
      method="post"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setProblem(null);
        const { error } = await authClient.deleteUser({
          password: String(new FormData(event.currentTarget).get("password")),
        });
        if (error) {
          setProblem(error.message ?? tryAgain);
          setBusy(false);
          return;
        }
        // A full load drops pages the router cached for this person.
        window.location.assign("/");
      }}
    >
      <label className="flex flex-col gap-2 font-semibold">
        Type your password to delete everything
        <input
          autoComplete="current-password"
          className="op-input"
          name="password"
          required
          type="password"
        />
      </label>
      {problem ? <Problem>{problem}</Problem> : null}
      <button className="op-button" disabled={busy} type="submit">
        {busy ? "Deleting..." : "Delete my account"}
      </button>
    </form>
  );
}
