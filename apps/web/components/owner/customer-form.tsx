"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { Customer, CustomerInput, Profile } from "@ownerpilot/contracts";

import { ActionBar, Problem, Screen } from "@/components/owner/screen";
import { errorText, saveWork } from "@/lib/owner/client";

const optional = <span className="op-quiet font-normal">(optional)</span>;

export function CustomerForm({
  profile,
  customer,
}: {
  profile: Profile;
  customer?: Customer;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body: CustomerInput = {
      name: String(form.get("name")).trim(),
      email: String(form.get("email")),
      phone: String(form.get("phone")),
      notes: String(form.get("notes")),
    };
    if (!body.name) {
      setProblem("Add their name first.");
      return;
    }
    setSaving(true);
    setProblem(null);
    try {
      const saved = await saveWork<Customer>(
        customer ? `/customers/${customer.id}` : "/customers",
        body,
      );
      router.replace(`/customers/${saved.id}`);
      router.refresh();
    } catch (error) {
      setProblem(errorText(error));
      setSaving(false);
    }
  }

  return (
    <form className="flex flex-1 flex-col" onSubmit={save}>
      <Screen
        back={customer ? `/customers/${customer.id}` : "/customers"}
        footer={
          <ActionBar>
            <button className="op-button" disabled={saving} type="submit">
              {saving ? "Saving..." : "Save"}
            </button>
          </ActionBar>
        }
        label={profile.businessName}
        text={
          customer
            ? "Their jobs change too. Invoices you made stay the same."
            : "People you name on a job are added for you."
        }
        title={customer ? "Change their details" : "Add a customer"}
        trade={profile.trade}
      >
        <div className="op-card flex flex-col gap-4">
          <label className="flex flex-col gap-2 font-semibold">
            Name
            <input
              className="op-input"
              defaultValue={customer?.name}
              maxLength={160}
              name="name"
            />
          </label>
          <label className="flex flex-col gap-2 font-semibold">
            <span>Phone {optional}</span>
            <input
              className="op-input"
              defaultValue={customer?.phone}
              maxLength={40}
              name="phone"
              type="tel"
            />
          </label>
          <label className="flex flex-col gap-2 font-semibold">
            <span>Email {optional}</span>
            <input
              className="op-input"
              defaultValue={customer?.email}
              maxLength={200}
              name="email"
              type="email"
            />
          </label>
        </div>
        <label className="op-card flex flex-col gap-2 font-semibold">
          <span>Notes {optional}</span>
          <span className="op-quiet text-[15px] font-normal">
            What helps next time: an address, a gate code, what they like. Only
            you see this.
          </span>
          <textarea
            className="op-input min-h-36 leading-relaxed font-normal"
            defaultValue={customer?.notes}
            maxLength={4000}
            name="notes"
          />
        </label>
        {problem ? <Problem>{problem}</Problem> : null}
      </Screen>
    </form>
  );
}
