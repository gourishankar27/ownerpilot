import type { Profile, YearCard } from "@ownerpilot/contracts";

import { monthName } from "@/lib/owner/dates";
import { wholeDollars } from "@/lib/owner/money";
import { trades } from "@/lib/owner/trades";

/** Fits a post or a story without being cut. */
export const yearSize = { width: 1080, height: 1350 };

/** What the fonts can draw. Anything else would be fetched from another company. */
const drawable = (text: string) =>
  text
    .replace(
      /[^\u0020-\u007e\u00a1-\u017e\u2013\u2014\u2018\u2019\u201c\u201d]/g,
      "",
    )
    .replace(/\s+/g, " ")
    .trim();

/** The two or four proudest numbers. */
export function yearFacts(card: YearCard): [string, string][] {
  const count = (many: number, one: string, more: string): [string, string] => [
    many.toLocaleString("en-US"),
    many === 1 ? one : more,
  ];
  const facts: [string, string][] = [];
  if (card.jobs) facts.push(count(card.jobs, "job done", "jobs done"));
  if (card.sold) facts.push(count(card.sold, "thing sold", "things sold"));
  if (card.customers)
    facts.push(count(card.customers, "customer", "customers"));
  if (card.reviews)
    facts.push([
      (card.starTenths / 10).toFixed(1),
      `stars from ${card.reviews} ${card.reviews === 1 ? "review" : "reviews"}`,
    ]);
  if (card.minutes >= 60)
    facts.push(count(Math.round(card.minutes / 60), "hour", "hours of work"));
  if (card.busiestMonth)
    facts.push([monthName(card.busiestMonth), "my busiest month"]);
  return facts.slice(0, 4);
}

/** Drawn by the server as a picture, so it only uses styles that support it. */
export function YearPicture({
  card,
  profile,
  showMade,
}: {
  card: YearCard;
  profile: Profile;
  showMade: boolean;
}) {
  const { main, dark, accent, art } = trades[profile.trade];
  const facts = yearFacts(card);
  const name = drawable(profile.businessName);
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: main,
        color: "#ffffff",
        fontFamily: "Figtree",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -170,
          right: -190,
          width: 720,
          height: 720,
          borderRadius: 720,
          background: dark,
        }}
      />
      <svg
        height={380}
        style={{ position: "absolute", top: 72, right: 56 }}
        viewBox="0 0 120 120"
        width={380}
      >
        {art.map((shape, index) => (
          <path
            key={index}
            d={shape.d}
            fill={shape.fill ?? "none"}
            stroke={shape.stroke ?? "none"}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={shape.width ?? 0}
          />
        ))}
      </svg>
      <div style={{ display: "flex", flexDirection: "column", width: 520 }}>
        <div style={{ fontSize: 44, fontWeight: 700 }}>My year in work</div>
        <div
          style={{ fontFamily: "Gabarito", fontSize: 200, lineHeight: 1.05 }}
        >
          {String(card.year)}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        {showMade ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "28px 40px",
              borderRadius: 40,
              background: accent,
              color: "#17181c",
            }}
          >
            <div style={{ fontSize: 44, fontWeight: 700 }}>I made</div>
            <div style={{ fontFamily: "Gabarito", fontSize: 92 }}>
              {wholeDollars(card.madeCents)}
            </div>
          </div>
        ) : null}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 28 }}>
          {facts.map(([value, label]) => (
            <div
              key={label}
              style={{
                display: "flex",
                flexDirection: "column",
                flexGrow: 1,
                width: 440,
                padding: "32px 40px",
                borderRadius: 40,
                background: "#ffffff",
                color: "#17181c",
              }}
            >
              <div
                style={{
                  fontFamily: "Gabarito",
                  fontSize: value.length > 6 ? 72 : 104,
                  lineHeight: value.length > 6 ? 1.5 : 1.05,
                  color: dark,
                }}
              >
                {value}
              </div>
              <div style={{ fontSize: 38, fontWeight: 700 }}>{label}</div>
            </div>
          ))}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontFamily: "Gabarito",
          fontSize: name.length > 36 ? 48 : 64,
          lineHeight: 1.1,
        }}
      >
        {name || trades[profile.trade].name}
      </div>
    </div>
  );
}
