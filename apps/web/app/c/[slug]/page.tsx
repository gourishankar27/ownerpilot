import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CardView } from "@/components/owner/card-view";
import { OwnerFrame } from "@/components/owner/frame";
import { Screen } from "@/components/owner/screen";
import { appEnv } from "@/lib/env";
import { loadPublicCard } from "@/lib/owner/public";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const card = await loadPublicCard((await params).slug);
  // Only people who get the link should find the page, not search engines.
  const robots = { index: false, follow: false };
  if (!card) return { title: "Not shared | OwnerPilot", robots };
  const description = [card.headline, card.area].filter(Boolean).join(", ");
  return {
    title: card.name,
    description,
    robots,
    openGraph: { title: card.name, description, type: "website" },
  };
}

/** The page someone shares. Anyone with the link can open it, without an account. */
export default async function SharedCardPage({ params }: Props) {
  const { slug } = await params;
  const card = await loadPublicCard(slug);
  if (!card) notFound();
  return (
    <OwnerFrame trade={card.trade}>
      <Screen
        label={card.headline}
        title={card.name}
        trade={card.trade}
        footer={
          <footer className="op-quiet flex flex-wrap items-center justify-center gap-x-5 px-4 pb-6 text-[15px]">
            <Link className="op-link" href="/">
              Made with OwnerPilot
            </Link>
            {appEnv.supportEmail ? (
              <a
                className="op-link"
                href={`mailto:${appEnv.supportEmail}?subject=${encodeURIComponent(`Problem with the page ${slug}`)}`}
              >
                Report this page
              </a>
            ) : null}
          </footer>
        }
      >
        <CardView card={card} reviews={card.reviews} />
      </Screen>
    </OwnerFrame>
  );
}
