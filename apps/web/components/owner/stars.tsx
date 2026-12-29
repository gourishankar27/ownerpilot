import { Star } from "lucide-react";

/** Filled stars out of five. */
export function Stars({ stars }: { stars: number }) {
  return (
    <span
      aria-label={`${stars} out of 5 stars`}
      className="flex gap-0.5"
      role="img"
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          aria-hidden="true"
          fill={star <= stars ? "var(--op-accent)" : "none"}
          size={22}
          strokeWidth={2}
        />
      ))}
    </span>
  );
}
