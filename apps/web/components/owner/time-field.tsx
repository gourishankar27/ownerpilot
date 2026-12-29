"use client";

import { useState } from "react";

export function TimeField({
  label,
  minutes,
  small,
  onChange,
}: {
  label: string;
  minutes: number;
  /** Counts minutes for a product, hours for a job. */
  small: boolean;
  onChange: (minutes: number) => void;
}) {
  const unit = small ? 1 : 60;
  const step = small ? 1 : 30;
  const [text, setText] = useState(String(+(minutes / unit).toFixed(2)));

  function set(next: number) {
    const safe = Math.min(600_000, Math.max(0, next));
    onChange(safe);
    setText(String(+(safe / unit).toFixed(2)));
  }

  return (
    <div className="op-card op-row py-3">
      <span className="font-semibold">{label}</span>
      <span className="flex items-center gap-1.5">
        <button
          aria-label="Less time"
          className="op-step"
          onClick={() => set(minutes - step)}
          type="button"
        >
          −
        </button>
        <label className="flex items-center gap-1 font-bold">
          <input
            aria-label={`${label}, in ${small ? "minutes" : "hours"}`}
            className="op-input w-[60px] px-1 text-center"
            inputMode="decimal"
            onBlur={() => set(minutes)}
            onChange={(event) => {
              setText(event.target.value);
              const value = Number(event.target.value);
              if (event.target.value.trim() && value >= 0) {
                onChange(Math.min(600_000, Math.round(value * unit)));
              }
            }}
            value={text}
          />
          {small ? "min" : "h"}
        </label>
        <button
          aria-label="More time"
          className="op-step"
          onClick={() => set(minutes + step)}
          type="button"
        >
          +
        </button>
      </span>
    </div>
  );
}
