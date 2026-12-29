import { appEnv } from "@/lib/env";

/** Tells Chrome which Android app may show this site full screen. */
export const dynamic = "force-dynamic";

export function GET() {
  const { androidPackage, androidCertificates } = appEnv;
  return Response.json(
    androidCertificates.length
      ? [
          {
            relation: ["delegate_permission/common.handle_all_urls"],
            target: {
              namespace: "android_app",
              package_name: androidPackage,
              sha256_cert_fingerprints: androidCertificates,
            },
          },
        ]
      : [],
  );
}
