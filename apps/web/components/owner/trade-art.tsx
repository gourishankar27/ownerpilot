import type { TradeKey } from "@ownerpilot/contracts";

import { trades } from "@/lib/owner/trades";

export function TradeArt({
  trade,
  className,
}: {
  trade: TradeKey;
  className?: string;
}) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 120 120">
      {trades[trade].art.map((shape) => (
        <path
          key={shape.d + (shape.fill ?? shape.stroke)}
          d={shape.d}
          fill={shape.fill ?? "none"}
          stroke={shape.stroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={shape.width}
        />
      ))}
    </svg>
  );
}
