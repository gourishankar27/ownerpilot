import { after } from "next/server";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";

import { pool } from "@/lib/db";
import { appEnv } from "@/lib/env";
import { serverApi } from "@/lib/server-api";

const devSecret = "ownerpilot-dev-secret-change-before-production";

/** The development secret is public: anyone could use it to forge a session. */
function authSecret() {
  const secret = process.env.AUTH_SECRET;
  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build" &&
    (!secret || secret.length < 32 || secret === devSecret)
  ) {
    throw new Error(
      "Set AUTH_SECRET to your own random value of at least 32 characters.",
    );
  }
  return secret || devSecret;
}

/** The API sends our emails: the mail settings live only there. */
async function emailLink(
  kind: "reset" | "confirm",
  user: { id: string; email: string },
  url: string,
) {
  const response = await serverApi(user)(`/api/account/${kind}-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: user.email, url }),
  });
  if (!response.ok) {
    throw new Error(`The ${kind} email was refused: ${response.status}.`);
  }
}

export const auth = betterAuth({
  appName: "OwnerPilot",
  baseURL: appEnv.appUrl,
  secret: authSecret(),
  database: pool,
  trustedOrigins: [appEnv.appUrl],
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    requireEmailVerification: appEnv.confirmEmail,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: ({ user, url }) => emailLink("reset", user, url),
  },
  emailVerification: {
    sendOnSignUp: appEnv.confirmEmail,
    sendOnSignIn: appEnv.confirmEmail,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: ({ user, url }) => emailLink("confirm", user, url),
  },
  user: {
    deleteUser: {
      enabled: true,
      // The sign-in is deleted only after all business data is gone.
      beforeDelete: async (user) => {
        const response = await serverApi(user)("/api/account", {
          method: "DELETE",
        }).catch(() => null);
        if (!response?.ok) {
          throw new APIError("SERVICE_UNAVAILABLE", {
            message: "Nothing was deleted. Please try again in a minute.",
          });
        }
      },
    },
  },
  advanced: {
    // Sign-in limits count tries for each address. Name the header that the
    // host itself sets, or people can make up a new address for every try.
    ipAddress: {
      ipAddressHeaders: [process.env.CLIENT_IP_HEADER ?? "x-forwarded-for"],
    },
    // Emails go out after the answer, so its timing does not show who has an account.
    backgroundTasks: { handler: (work) => after(() => work) },
  },
});
