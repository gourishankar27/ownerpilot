/**
 * Read when the server runs, not when it is built, so one build works anywhere.
 * Only for the server: browser code uses the address of the page it is on.
 */
const env = process.env;

/** Next.js writes NEXT_PUBLIC_ values into the build, unless the name is looked up like this. */
const live = (name: string) => process.env[name];

/** Some hosts give only "name:port" for a private service. */
const withScheme = (address: string) =>
  address.includes("://") ? address : `http://${address}`;

export const appEnv = {
  apiBaseUrl: withScheme(
    env.INTERNAL_API_BASE_URL ??
      live("NEXT_PUBLIC_API_BASE_URL") ??
      "http://localhost:8000",
  ),
  appUrl:
    live("NEXT_PUBLIC_APP_URL") ??
    env.RENDER_EXTERNAL_URL ??
    "http://localhost:3000",
  databaseUrl:
    env.DATABASE_URL ??
    "postgresql://postgres:postgres@localhost:5433/ownerpilot",
  /** Whether new people must open a link in an email first. Needs a server that can email. */
  confirmEmail: env.CONFIRM_EMAIL === "true",
  supportEmail: env.SUPPORT_EMAIL ?? "",
  androidPackage: env.ANDROID_PACKAGE ?? "app.ownerpilot",
  /** SHA-256 fingerprints of the keys the Android app is signed with. */
  androidCertificates: (env.ANDROID_CERTIFICATES ?? "")
    .split(",")
    .map((print) => print.trim())
    .filter(Boolean),
  showOlderTools: env.SHOW_OLDER_TOOLS !== "false",
};
