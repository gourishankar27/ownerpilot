/**
 * Read when the server runs, not when it is built, so one build works anywhere.
 * Only for the server: browser code uses the address of the page it is on.
 */
const env = process.env;

/** Some hosts give only "name:port" for a private service. */
const withScheme = (address: string) =>
  address.includes("://") ? address : `http://${address}`;

export const appEnv = {
  apiBaseUrl: withScheme(
    env.INTERNAL_API_BASE_URL ??
      env.NEXT_PUBLIC_API_BASE_URL ??
      "http://localhost:8000",
  ),
  appUrl:
    env.NEXT_PUBLIC_APP_URL ??
    env.RENDER_EXTERNAL_URL ??
    "http://localhost:3000",
  databaseUrl:
    env.DATABASE_URL ??
    "postgresql://postgres:postgres@localhost:5433/ownerpilot",
  supportEmail: env.SUPPORT_EMAIL ?? "",
  showOlderTools: env.SHOW_OLDER_TOOLS !== "false",
};
