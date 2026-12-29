"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Problem } from "@/components/owner/screen";
import { authClient } from "@/lib/auth-client";

const schema = z.object({
  name: z.string().optional(),
  email: z.email("Check your email address."),
  password: z.string().min(8, "Use at least 8 characters."),
});

type AuthInput = z.infer<typeof schema>;

/** Where the link in the email ends up. It shows a page when the link is too old. */
const confirmed = "/auth/confirmed";

function ConfirmEmail({ email }: { email: string }) {
  const [sent, setSent] = useState<"no" | "busy" | "yes" | "failed">("no");
  return (
    <div className="flex flex-col gap-3" role="status">
      <h2 className="op-num text-xl">Check your email</h2>
      <p>
        We sent a link to <b className="break-all">{email}</b>. Open it to
        start. It works for one day. Look in your spam folder too.
      </p>
      <button
        className="op-button op-button-plain"
        disabled={sent === "busy" || sent === "yes"}
        onClick={async () => {
          setSent("busy");
          const { error } = await authClient.sendVerificationEmail({
            email,
            callbackURL: confirmed,
          });
          setSent(error ? "failed" : "yes");
        }}
        type="button"
      >
        {sent === "yes"
          ? "Sent again"
          : sent === "busy"
            ? "One moment..."
            : "Send it again"}
      </button>
      {sent === "failed" ? (
        <Problem>That did not work. Please try again in a minute.</Problem>
      ) : null}
      <p className="op-quiet text-[15px]">
        Is the address wrong? Go back and create the account again.
      </p>
    </div>
  );
}

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const form = useForm<AuthInput>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", name: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    setBusy(true);

    const result =
      mode === "sign-in"
        ? await authClient.signIn.email({
            email: values.email,
            password: values.password,
            callbackURL: confirmed,
          })
        : await authClient.signUp.email({
            email: values.email,
            password: values.password,
            name: values.name || "Owner",
            callbackURL: confirmed,
          });

    // Nobody is signed in until the link in the email was opened.
    if (
      result.error
        ? result.error.code === "EMAIL_NOT_VERIFIED"
        : !result.data.token
    ) {
      setConfirm(values.email);
      return;
    }
    if (result.error) {
      setError(result.error.message ?? "That did not work. Please try again.");
      setBusy(false);
      return;
    }

    // A full load, so pages cached while signed out are dropped.
    window.location.assign("/home");
  });

  if (confirm) return <ConfirmEmail email={confirm} />;

  const invalid = form.formState.errors;

  return (
    // POST keeps the password out of the address bar if scripts have not loaded yet.
    <form className="space-y-4" method="post" onSubmit={onSubmit}>
      {mode === "sign-up" ? (
        <label className="block space-y-2">
          <span className="font-semibold">Name</span>
          <input
            className="op-input"
            autoComplete="name"
            {...form.register("name")}
          />
        </label>
      ) : null}

      <label className="block space-y-2">
        <span className="font-semibold">Email</span>
        <input
          className="op-input"
          autoComplete="email"
          type="email"
          {...form.register("email")}
        />
      </label>

      <label className="block space-y-2">
        <span className="font-semibold">Password</span>
        <input
          className="op-input"
          autoComplete={
            mode === "sign-in" ? "current-password" : "new-password"
          }
          type="password"
          placeholder="At least 8 characters"
          {...form.register("password")}
        />
      </label>

      {invalid.email || invalid.password ? (
        <Problem>{invalid.email?.message ?? invalid.password?.message}</Problem>
      ) : null}
      {error ? <Problem>{error}</Problem> : null}

      <button className="op-button" disabled={busy} type="submit">
        {busy
          ? "One moment..."
          : mode === "sign-in"
            ? "Sign in"
            : "Create account"}
      </button>
    </form>
  );
}
