"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

import type { Card, CardInput, Profile, Service } from "@ownerpilot/contracts";

import { ActionBar, Problem, Screen } from "@/components/owner/screen";
import { serviceKinds } from "@/lib/owner/card";
import { errorText, saveWork } from "@/lib/owner/client";
import { fromCents, toCents } from "@/lib/owner/money";

type Row = { id: number; title: string; kind: Service["kind"]; price: string };

const MOST = 30;
const optional = <span className="op-quiet font-normal">(optional)</span>;

const toRow = (service: Service, id: number): Row => ({
  id,
  title: service.title,
  kind: service.kind,
  price: fromCents(service.priceCents),
});

export function CardForm({
  profile,
  card,
  headline,
  saved,
}: {
  profile: Profile;
  card: Card | null;
  /** What they do, for a new page. */
  headline: string;
  /** Ready-made jobs and products that can be added with one tap. */
  saved: Service[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(
    card?.services.length
      ? card.services.map(toRow)
      : [{ id: 0, title: "", kind: "from", price: "" }],
  );
  const [phone, setPhone] = useState(card?.phone ?? "");
  const [email, setEmail] = useState(card?.email ?? "");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const nextId = Math.max(-1, ...rows.map((row) => row.id)) + 1;
  const change = (id: number, next: Partial<Row>) =>
    setRows(rows.map((row) => (row.id === id ? { ...row, ...next } : row)));
  const add = (service: Service) =>
    setRows([
      ...rows.filter((row) => row.title.trim() || row.price.trim()),
      toRow(service, nextId),
    ]);
  const unused = saved.filter(
    (service) => !rows.some((row) => row.title.trim() === service.title),
  );

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const services: Service[] = [];
    for (const row of rows) {
      const title = row.title.trim();
      if (!title && !row.price.trim()) continue;
      const cents = row.kind === "ask" ? 0 : toCents(row.price);
      if (!title) {
        setProblem(`Say what costs ${row.price}, or remove that line.`);
        return;
      }
      if (row.kind !== "ask" && !cents) {
        setProblem(`Add a price for ${title}, or pick “Ask me”.`);
        return;
      }
      services.push({ title, kind: row.kind, priceCents: cents ?? 0 });
    }
    const body: CardInput = {
      name: String(form.get("name")).trim(),
      headline: String(form.get("headline")),
      area: String(form.get("area")),
      about: String(form.get("about")),
      phone,
      email,
      services,
    };
    if (!body.name) {
      setProblem("Add a name for your page first.");
      return;
    }
    setSaving(true);
    setProblem(null);
    try {
      await saveWork<Card>("/card", body);
      router.replace("/card");
      router.refresh();
    } catch (error) {
      setProblem(errorText(error));
      setSaving(false);
    }
  }

  return (
    <form className="flex flex-1 flex-col" onSubmit={save}>
      <Screen
        back="/card"
        footer={
          <ActionBar>
            <button className="op-button" disabled={saving} type="submit">
              {saving
                ? "Saving..."
                : card?.shared
                  ? "Save, people see it right away"
                  : "Save and look at it"}
            </button>
          </ActionBar>
        }
        label={profile.businessName}
        text="Only what you type here is on it."
        title={card ? "Change your page" : "Make your page"}
        trade={profile.trade}
      >
        <div className="op-card flex flex-col gap-4">
          <label className="flex flex-col gap-2 font-semibold">
            Name
            <input
              className="op-input"
              defaultValue={card?.name ?? profile.businessName}
              maxLength={160}
              name="name"
            />
          </label>
          <label className="flex flex-col gap-2 font-semibold">
            <span>What you do {optional}</span>
            <input
              className="op-input"
              defaultValue={card ? card.headline : headline}
              maxLength={120}
              name="headline"
            />
          </label>
          <label className="flex flex-col gap-2 font-semibold">
            <span>Where you work {optional}</span>
            <input
              className="op-input"
              defaultValue={card?.area}
              maxLength={120}
              name="area"
              placeholder="A city or area, not your home address"
            />
          </label>
          <label className="flex flex-col gap-2 font-semibold">
            <span>About you {optional}</span>
            <textarea
              className="op-input min-h-28 leading-relaxed"
              defaultValue={card?.about}
              maxLength={600}
              name="about"
              placeholder="What are you good at? Why do people pick you?"
            />
          </label>
        </div>

        <fieldset className="op-card flex min-w-0 flex-col gap-3">
          <legend className="sr-only">Your prices</legend>
          <p aria-hidden="true" className="op-num text-xl">
            Your prices
          </p>
          {rows.map((row, index) => (
            <div
              key={row.id}
              className="op-line flex flex-col gap-2 pb-3.5 last:border-0"
            >
              <div className="flex items-center gap-2">
                <input
                  aria-label={`What you offer, line ${index + 1}`}
                  className="op-input"
                  maxLength={80}
                  onChange={(event) =>
                    change(row.id, { title: event.target.value })
                  }
                  placeholder="For example, dinner for 8"
                  value={row.title}
                />
                <button
                  aria-label={`Remove line ${index + 1}`}
                  className="grid size-11 flex-none place-items-center rounded-full"
                  onClick={() =>
                    setRows(rows.filter((other) => other.id !== row.id))
                  }
                  type="button"
                >
                  <X aria-hidden="true" size={20} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label={`Kind of price, line ${index + 1}`}
                  className="op-input"
                  onChange={(event) =>
                    change(row.id, {
                      kind: event.target.value as Service["kind"],
                    })
                  }
                  value={row.kind}
                >
                  {serviceKinds.map(({ kind, label }) => (
                    <option key={kind} value={kind}>
                      {label}
                    </option>
                  ))}
                </select>
                {row.kind === "ask" ? null : (
                  <input
                    aria-label={`Price, line ${index + 1}`}
                    className="op-input"
                    inputMode="decimal"
                    onChange={(event) =>
                      change(row.id, { price: event.target.value })
                    }
                    placeholder="$0"
                    value={row.price}
                  />
                )}
              </div>
            </div>
          ))}
          {rows.length < MOST ? (
            <button
              className="op-link self-start"
              onClick={() =>
                setRows([
                  ...rows,
                  { id: nextId, title: "", kind: "from", price: "" },
                ])
              }
              type="button"
            >
              Add another price
            </button>
          ) : null}
          {unused.length && rows.length < MOST ? (
            <div className="flex flex-col gap-2">
              <p className="font-semibold">Add one you saved before</p>
              <div className="flex flex-wrap gap-2">
                {unused.map((service, index) => (
                  <button
                    key={index}
                    className="op-chip"
                    onClick={() => add(service)}
                    type="button"
                  >
                    {service.title}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </fieldset>

        <div className="op-card flex flex-col gap-4">
          <p>
            <b>How can people reach you?</b> Anyone with your link sees this.
            Leave out what you want to keep private.
          </p>
          <label className="flex flex-col gap-2 font-semibold">
            <span>Phone {optional}</span>
            <input
              className="op-input"
              maxLength={40}
              onChange={(event) => setPhone(event.target.value)}
              type="tel"
              value={phone}
            />
          </label>
          {profile.phone && !phone ? (
            <button
              className="op-chip self-start"
              onClick={() => setPhone(profile.phone)}
              type="button"
            >
              Show {profile.phone}
            </button>
          ) : null}
          <label className="flex flex-col gap-2 font-semibold">
            <span>Email {optional}</span>
            <input
              className="op-input"
              maxLength={200}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              value={email}
            />
          </label>
          {profile.email && !email ? (
            <button
              className="op-chip self-start"
              onClick={() => setEmail(profile.email)}
              type="button"
            >
              Show {profile.email}
            </button>
          ) : null}
        </div>
        {problem ? <Problem>{problem}</Problem> : null}
      </Screen>
    </form>
  );
}
