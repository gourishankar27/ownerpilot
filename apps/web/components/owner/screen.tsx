import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import type { TradeKey } from "@ownerpilot/contracts";

import { TradeArt } from "@/components/owner/trade-art";

/** Colored header with the trade's drawing, then the cards of the screen. */
export function Screen({
  trade,
  label,
  title,
  text,
  back,
  children,
  footer,
}: {
  trade: TradeKey;
  /** Above the title, usually the business name. */
  label?: string;
  title: string;
  text?: string;
  back?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <>
      <main className="flex flex-1 flex-col">
        <header className="relative min-h-[196px] overflow-hidden bg-[var(--op-main)] px-5 pt-3.5 pb-[50px] text-white sm:rounded-b-[28px]">
          <div
            aria-hidden="true"
            className="absolute -top-10 -right-[70px] size-[250px] rounded-full bg-[var(--op-dark)]"
          />
          <TradeArt
            className="absolute right-[-6px] bottom-[26px] size-[132px]"
            trade={trade}
          />
          <div
            className={`relative flex items-center gap-2 ${back || label ? "min-h-11" : ""}`}
          >
            {back ? (
              <Link
                aria-label="Back"
                className="-ml-1.5 grid size-11 place-items-center rounded-full bg-[var(--op-dark)]"
                href={back}
              >
                <ChevronLeft aria-hidden="true" size={24} strokeWidth={3} />
              </Link>
            ) : null}
            <span className="op-num truncate text-lg">{label}</span>
          </div>
          <div className="relative flex w-[calc(100%-130px)] flex-col gap-2 pt-2.5">
            <h1 className="op-title break-words">{title}</h1>
            {text ? <p className="text-[15px]">{text}</p> : null}
          </div>
        </header>
        <div className="relative -mt-[30px] flex flex-col gap-3.5 px-4 pb-6">
          {children}
        </div>
      </main>
      {footer}
    </>
  );
}

/** Keeps the screen's main button in reach of a thumb. */
export function ActionBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 bg-[var(--op-tint)] px-4 pt-3 pb-[max(22px,env(safe-area-inset-bottom))]">
      {children}
    </div>
  );
}

export function Problem({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="rounded-2xl bg-[#17181c] px-4 py-3 font-semibold text-white"
      role="alert"
    >
      {children}
    </p>
  );
}

export function Tip({ children }: { children: React.ReactNode }) {
  return (
    <div className="op-card flex items-center gap-3.5">
      <svg aria-hidden="true" className="w-12 flex-none" viewBox="0 0 48 48">
        <circle cx="24" cy="24" fill="var(--op-accent)" r="24" />
        <path
          d="M24 11a9 9 0 0 0-5 16.5V31h10v-3.5A9 9 0 0 0 24 11zM20 35h8"
          fill="#fff"
          stroke="#17181c"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.5"
        />
      </svg>
      <div>{children}</div>
    </div>
  );
}
