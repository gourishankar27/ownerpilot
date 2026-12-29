import { betterAuth } from "better-auth";

import { appEnv } from "@/lib/env";
import { pool } from "@/lib/db";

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

export const auth = betterAuth({
  appName: "OwnerPilot",
  baseURL: appEnv.appUrl,
  secret: authSecret(),
  database: pool,
  trustedOrigins: [appEnv.appUrl],
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    requireEmailVerification: false,
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
});
