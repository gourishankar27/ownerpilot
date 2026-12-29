import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

import type { Profile, YearCard } from "@ownerpilot/contracts";

import { refuse } from "@/lib/api-gateway";
import { YearPicture, yearSize } from "@/components/owner/year-picture";
import { serverApi } from "@/lib/server-api";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

const font = (file: string) => readFile(join(process.cwd(), "fonts", file));

/** The year as a picture. What was made is on it only when asked for. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ year: string }> },
) {
  const session = await getSession();
  if (!session?.user) return refuse(401, "Sign in to continue.");
  const { year } = await params;
  if (!/^20\d\d$/.test(year)) return refuse(404, "Unknown year.");
  const send = serverApi(session.user);
  const [card, profile] = await Promise.all(
    [`/api/work/year-card/${year}`, "/api/work/profile"].map((path) =>
      send(path),
    ),
  );
  if (!card.ok || !profile.ok) return refuse(404, "Unknown year.");
  const [text, bold, display] = await Promise.all([
    font("Figtree-Regular.ttf"),
    font("Figtree-Bold.ttf"),
    font("Gabarito-ExtraBold.ttf"),
  ]);
  return new ImageResponse(
    <YearPicture
      card={(await card.json()) as YearCard}
      profile={(await profile.json()) as Profile}
      showMade={new URL(request.url).searchParams.get("made") === "1"}
    />,
    {
      ...yearSize,
      headers: { "Cache-Control": "no-store" },
      fonts: [
        { name: "Figtree", data: text, weight: 400 },
        { name: "Figtree", data: bold, weight: 700 },
        { name: "Gabarito", data: display, weight: 800 },
      ],
    },
  );
}
