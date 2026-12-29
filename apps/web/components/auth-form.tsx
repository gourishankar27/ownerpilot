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

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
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
            callbackURL: "/home",
          })
        : await authClient.signUp.email({
            email: values.email,
            password: values.password,
            name: values.name || "Owner",
            callbackURL: "/home",
          });

    if (result.error) {
      setError(result.error.message ?? "That did not work. Please try again.");
      setBusy(false);
      return;
    }

    // A full load, so pages cached while signed out are dropped.
    window.location.assign("/home");
  });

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
