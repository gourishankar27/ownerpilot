"use client";

import { useState } from "react";

import type { Customer } from "@ownerpilot/contracts";

import { WorkList } from "@/components/owner/work-list";
import { customerItem } from "@/lib/owner/items";

/** Everyone, with a search box once the list gets long. */
export function CustomerList({ customers }: { customers: Customer[] }) {
  const [search, setSearch] = useState("");
  const wanted = search.trim().toLowerCase();
  const found = customers.filter((customer) =>
    `${customer.name} ${customer.phone} ${customer.email}`
      .toLowerCase()
      .includes(wanted),
  );
  return (
    <>
      {customers.length > 8 ? (
        <div className="op-card">
          <input
            aria-label="Find a customer"
            className="op-input"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Find a customer"
            type="search"
            value={search}
          />
        </div>
      ) : null}
      {found.length ? (
        <WorkList items={found.map(customerItem)} />
      ) : (
        <p className="op-card">Nobody by that name.</p>
      )}
    </>
  );
}
