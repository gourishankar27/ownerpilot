import Link from "next/link";

import { OwnerFrame } from "@/components/owner/frame";
import { TradeArt } from "@/components/owner/trade-art";
import { tradeKeys, trades } from "@/lib/owner/trades";

const promises = [
  [
    "Know what to charge",
    "Add your costs and your time. See a fair price, and why.",
  ],
  [
    "Send a quote",
    "Share it from your phone. Turn it into an invoice in one tap.",
  ],
  ["See who owes you", "Track deposits and payments, with friendly reminders."],
  ["Know what you made", "Your real profit, and what each hour earned you."],
];

export default function WelcomePage() {
  return (
    <OwnerFrame trade="sell">
      <main className="flex flex-1 flex-col gap-6 px-4 py-6">
        <p className="op-num px-1 text-xl">OwnerPilot</p>
        <h1 className="op-title px-1 text-[42px]">
          Work for yourself? Know what to charge, and what you really made.
        </h1>
        <div aria-hidden="true" className="grid grid-cols-4 gap-2">
          {tradeKeys.map((key) => (
            <div
              key={key}
              className="aspect-square rounded-[18px] p-2"
              style={{ background: trades[key].main }}
            >
              <TradeArt trade={key} />
            </div>
          ))}
        </div>
        <p className="px-1 text-lg">
          For chefs, bartenders, mechanics, cleaners, developers, online sellers
          and anyone else who is their own boss.
        </p>
        <div className="flex flex-col gap-4">
          <Link className="op-button" href="/auth/sign-up">
            Create your account
          </Link>
          <Link className="op-button op-button-plain" href="/auth/sign-in">
            Sign in
          </Link>
        </div>
        <ul className="op-card flex flex-col gap-4">
          {promises.map(([title, text]) => (
            <li key={title}>
              <p className="op-num text-xl">{title}</p>
              <p className="op-quiet">{text}</p>
            </li>
          ))}
        </ul>
        <Link className="op-link self-center" href="/privacy">
          Privacy
        </Link>
      </main>
    </OwnerFrame>
  );
}
