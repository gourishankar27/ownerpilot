"use client";

import { useState } from "react";

import { Button } from "@ownerpilot/ui";

import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const [failed, setFailed] = useState(false);

  async function signOut() {
    const { error } = await authClient.signOut();
    if (error) {
      setFailed(true);
      return;
    }
    // A full load drops pages the router cached for this user.
    window.location.assign("/auth/sign-in");
  }

  return (
    <>
      <Button className="w-full" onClick={signOut} variant="secondary">
        Sign out
      </Button>
      {failed ? (
        <p className="text-sm">Could not sign out. Please try again.</p>
      ) : null}
    </>
  );
}
