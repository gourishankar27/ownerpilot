import type { TradeKey } from "@ownerpilot/contracts";

import { ownerFonts } from "@/lib/owner/fonts";
import { tradeColors } from "@/lib/owner/trades";

/** The page background, colors and phone-width column of every owner screen. */
export function OwnerFrame({
  trade,
  children,
}: {
  trade: TradeKey;
  children: React.ReactNode;
}) {
  return (
    <div className={`op-frame ${ownerFonts}`} style={tradeColors(trade)}>
      <div className="op-column">{children}</div>
    </div>
  );
}
