import Link from "next/link";

import type { Card } from "@ownerpilot/contracts";

import { ActionButton } from "@/components/owner/action-button";
import { CardView } from "@/components/owner/card-view";
import { OwnerNav } from "@/components/owner/nav";
import { Screen, Tip } from "@/components/owner/screen";
import { ShareLink } from "@/components/owner/share-link";
import { appEnv } from "@/lib/env";
import { loadWork, requireProfile } from "@/lib/owner/server";

function Sharing({ card }: { card: Card }) {
  if (!card.shared)
    return (
      <section aria-label="Sharing" className="op-card flex flex-col gap-3">
        <h2 className="op-num text-xl">Only you can see it</h2>
        <p>
          Check your page below. When you share it, anyone with the link can
          open it.
        </p>
        <ActionButton body={{ shared: true }} path="/card/share">
          Share my page
        </ActionButton>
      </section>
    );
  return (
    <section aria-label="Sharing" className="op-card flex flex-col gap-3">
      <h2 className="op-num text-xl">Your page is on</h2>
      <p>Anyone with this link can see it.</p>
      <ShareLink
        label="Send my page"
        message="Here is what I do and what it costs:"
        url={`${appEnv.appUrl.replace(/\/$/, "")}/c/${card.slug}`}
      />
      <ActionButton body={{ shared: false }} look="link" path="/card/share">
        Turn it off
      </ActionButton>
    </section>
  );
}

export default async function CardPage() {
  const profile = await requireProfile();
  const card = await loadWork<Card>("/card");
  return (
    <Screen
      back="/more"
      footer={<OwnerNav sells={profile.sells} />}
      label={profile.businessName}
      text="One link with your prices, to send or post."
      title="Your page to share"
      trade={profile.trade}
    >
      {card ? (
        <>
          <Sharing card={card} />
          <div className="op-row px-1">
            <h2 className="op-num text-xl">What people see</h2>
            <Link className="op-link" href="/card/edit">
              Change it
            </Link>
          </div>
          <section className="rounded-[22px] bg-[var(--op-main)] p-[18px] text-white">
            <p className="op-title break-words">{card.name}</p>
            {card.headline ? (
              <p className="pt-1 break-words">{card.headline}</p>
            ) : null}
          </section>
          <CardView card={card} />
        </>
      ) : (
        <>
          <section className="op-card flex flex-col gap-3">
            <h2 className="op-num text-xl">Make it in a minute</h2>
            <p>
              Say what you do, what it costs and how to reach you. You check it
              before anyone else can see it.
            </p>
            <Link className="op-button" href="/card/edit">
              Make my page
            </Link>
          </section>
          <Tip>
            Only what you type for this page is on it. Your costs, hours, jobs
            and customers never are.
          </Tip>
        </>
      )}
    </Screen>
  );
}
