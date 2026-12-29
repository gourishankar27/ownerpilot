/** Who a job is for, with a tap to pick someone from before. */
export function CustomerField({
  names,
  value,
  onChange,
}: {
  names: string[];
  value: string;
  onChange: (name: string) => void;
}) {
  const typed = value.trim().toLowerCase();
  const known = names.some((name) => name.toLowerCase() === typed);
  const matches = known
    ? []
    : names.filter((name) => name.toLowerCase().includes(typed)).slice(0, 4);
  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-2 font-semibold">
        <span>
          Who is it for?{" "}
          <span className="op-quiet font-normal">(optional)</span>
        </span>
        <input
          autoComplete="off"
          className="op-input"
          maxLength={160}
          onChange={(event) => onChange(event.target.value)}
          value={value}
        />
      </label>
      {matches.length ? (
        <div
          aria-label="Your customers"
          className="flex flex-wrap gap-2"
          role="group"
        >
          {matches.map((name) => (
            <button
              key={name}
              className="min-h-11 max-w-full cursor-pointer truncate rounded-full bg-[var(--op-tint)] px-4 font-bold text-[var(--op-dark)]"
              onClick={() => onChange(name)}
              type="button"
            >
              {name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
