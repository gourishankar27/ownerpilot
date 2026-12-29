"use client";

import { useState } from "react";

import { authClient } from "@/lib/auth-client";

export function SignOut() {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <button
        className="op-button op-button-plain"
        onClick={async () => {
          const { error } = await authClient.signOut();
          if (error) setFailed(true);
          // A full load drops pages the router cached for this person.
          else window.location.assign("/auth/sign-in");
        }}
        type="button"
      >
        Sign out
      </button>
      {failed ? (
        <p role="alert">Could not sign out. Please try again.</p>
      ) : null}
    </>
  );
}
