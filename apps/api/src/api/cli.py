from __future__ import annotations

import argparse

from api.services.demo_data import (
    current_user,
    db_cursor,
    ensure_workspace,
    reset_demo_workspace_data,
    seed_demo_workspace_data,
)


def seed_account(email: str) -> None:
    """Load the sample business into one account, only while it is still empty."""
    with db_cursor() as cursor:
        cursor.execute('select id from "user" where email = %s', (email.lower(),))
        user = cursor.fetchone()
        if user is None:
            raise SystemExit(f"No account uses {email}. Sign up in the app first.")
        current_user.set(user["id"])
        workspace_id = ensure_workspace(cursor)["id"]
        for table in (
            "products",
            "sales_transactions",
            "purchase_transactions",
            "expense_entries",
            "recurring_obligations",
            "business_documents",
        ):
            cursor.execute(
                f"select 1 from {table} where workspace_id = %s limit 1",
                (workspace_id,),
            )
            if cursor.fetchone():
                raise SystemExit("This account already has records. Nothing changed.")
        seed_demo_workspace_data(reset=False, cursor=cursor, workspace_id=workspace_id)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="OwnerPilot demo workspace data utilities."
    )
    parser.add_argument(
        "command",
        choices=["seed", "reset"],
        help="seed = idempotent load, reset = deterministic full reset + load",
    )
    parser.add_argument(
        "--email",
        help="with seed: load the sample business into this signed-up account",
    )
    args = parser.parse_args()

    if args.email:
        if args.command != "seed":
            parser.error("--email works only with seed")
        seed_account(args.email)
        print("Sample business loaded into the account.")
        return

    if args.command == "seed":
        seed_demo_workspace_data(reset=False)
        print("Demo data seeded (idempotent).")
        return

    reset_demo_workspace_data()
    print("Demo data reset and reloaded.")


if __name__ == "__main__":
    main()
