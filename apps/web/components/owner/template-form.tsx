"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Profile, Template, TemplateInput } from "@ownerpilot/contracts";

import { CostRows, costsFrom, rowsFrom } from "@/components/owner/cost-rows";
import { LineList, linesFrom, textsFrom } from "@/components/owner/line-list";
import { ActionBar, Problem, Screen } from "@/components/owner/screen";
import { TimeField } from "@/components/owner/time-field";
import { errorText, saveWork } from "@/lib/owner/client";
import { fromCents, toCents } from "@/lib/owner/money";

/** Makes or changes a ready-made job. */
export function TemplateForm({
  profile,
  start,
  id,
  back,
  children,
}: {
  profile: Profile;
  start: TemplateInput;
  /** Set when changing one that is already saved. */
  id?: string;
  back: string;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(start.title);
  const [rows, setRows] = useState(() => rowsFrom(start.costs));
  const [minutes, setMinutes] = useState(start.minutes);
  const [price, setPrice] = useState(fromCents(start.priceCents));
  const [lines, setLines] = useState(() => linesFrom(start.includes));
  const [tasks, setTasks] = useState(() => linesFrom(start.checklist));
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const priceCents = toCents(price);
    if (!title.trim()) {
      setProblem("Name it first.");
      return;
    }
    if (
      priceCents === null ||
      rows.some((row) => toCents(row.amount) === null)
    ) {
      setProblem("One of the amounts is not a number. Please check it.");
      return;
    }
    const body: TemplateInput = {
      title,
      costs: costsFrom(rows),
      minutes,
      priceCents,
      includes: textsFrom(lines),
      checklist: textsFrom(tasks),
    };
    setSaving(true);
    setProblem(null);
    try {
      await saveWork<Template>(id ? `/templates/${id}` : "/templates", body);
      router.replace("/templates");
      router.refresh();
    } catch (error) {
      setProblem(errorText(error));
      setSaving(false);
    }
  }

  return (
    <form className="flex flex-1 flex-col" onSubmit={save}>
      <Screen
        back={back}
        footer={
          <ActionBar>
            <button className="op-button" disabled={saving} type="submit">
              {saving ? "Saving..." : "Save"}
            </button>
          </ActionBar>
        }
        label={profile.businessName}
        text="Every new job starts from this. You can still change each one."
        title="Ready-made job"
        trade={profile.trade}
      >
        <div className="op-card flex flex-col gap-4">
          <label className="flex flex-col gap-2 font-semibold">
            What do you call it?
            <input
              className="op-input"
              maxLength={160}
              onChange={(event) => setTitle(event.target.value)}
              value={title}
            />
          </label>
          <label className="flex flex-col gap-2 font-semibold">
            Your usual price, $
            <input
              className="op-input"
              inputMode="decimal"
              onChange={(event) => setPrice(event.target.value)}
              placeholder="0"
              value={price}
            />
          </label>
        </div>
        <CostRows
          hint="What it usually costs you."
          onChange={setRows}
          rows={rows}
          title="Usual costs"
        />
        <TimeField
          label="Usual time"
          minutes={minutes}
          onChange={setMinutes}
          small={false}
        />
        <LineList
          hint="Filled in on every quote. Customers see these."
          lines={lines}
          name="Included"
          onChange={setLines}
          title="What is included"
        />
        <LineList
          hint="What to bring, do and not forget. Only you see it."
          lines={tasks}
          name="Checklist"
          onChange={setTasks}
          title="Checklist"
        />
        {problem ? <Problem>{problem}</Problem> : null}
        {children}
      </Screen>
    </form>
  );
}
