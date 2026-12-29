"use client";

import { X } from "lucide-react";

export type Line = { id: number; text: string };

export const linesFrom = (texts: string[]): Line[] =>
  texts.map((text, id) => ({ id, text }));

/** The lines as text, without the ones that were left empty. */
export const textsFrom = (lines: Line[]) =>
  lines.map((line) => line.text.trim()).filter(Boolean);

/** Short lines of text that can be changed, added and removed. */
export function LineList({
  title,
  hint,
  name,
  add = "Add a line",
  lines,
  onChange,
}: {
  title: string;
  hint?: string;
  /** Read aloud before each line's number, such as "Included". */
  name: string;
  add?: string;
  lines: Line[];
  onChange: (lines: Line[]) => void;
}) {
  return (
    <fieldset className="op-card min-w-0 pb-2">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden="true" className="op-num text-xl">
        {title}
      </p>
      {hint ? <p className="op-quiet text-[15px]">{hint}</p> : null}
      {lines.map((line, index) => (
        <div key={line.id} className="op-line flex items-center gap-2 py-2">
          <input
            aria-label={`${name}, line ${index + 1}`}
            className="op-input min-w-0"
            maxLength={200}
            onChange={(event) =>
              onChange(
                lines.map((item) =>
                  item.id === line.id
                    ? { ...item, text: event.target.value }
                    : item,
                ),
              )
            }
            value={line.text}
          />
          <button
            aria-label={`Remove line ${index + 1}`}
            className="-mr-2 grid size-9 flex-none cursor-pointer place-items-center rounded-full text-[#55585f]"
            onClick={() => onChange(lines.filter((item) => item !== line))}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>
      ))}
      <button
        className="op-link"
        disabled={lines.length >= 30}
        onClick={() =>
          onChange([
            ...lines,
            { id: Math.max(-1, ...lines.map((line) => line.id)) + 1, text: "" },
          ])
        }
        type="button"
      >
        {add}
      </button>
    </fieldset>
  );
}
