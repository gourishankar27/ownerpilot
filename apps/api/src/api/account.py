"""Account jobs the web server asks for: reset emails and deleting everything.

The web gateway does not pass browser requests to these routes. Only the web server
calls them, after it checked who is asking.
"""

from email.message import EmailMessage
import logging
import shutil
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
import psycopg
from pydantic import BaseModel

from api.config import get_settings
from api.mail import deliver
from api.rfq.auth import require_user
from api.rfq.config import settings as rfq_settings
from api.rfq.db import connection
from api.work.plans import stop_paying

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/account")


class LinkEmail(BaseModel):
    email: str
    url: str


def send_link(to: str, subject: str, text: str) -> dict[str, bool]:
    settings = get_settings()
    if not settings.can_email:
        raise HTTPException(503, "Email is not set up.")
    mail = EmailMessage()
    mail["Subject"] = subject
    mail["From"] = settings.mail_from
    mail["To"] = to
    mail.set_content(text)
    deliver(mail, settings)
    return {"ok": True}


@router.get("/mail")
def mail_status(_: str = Depends(require_user)) -> dict[str, bool]:
    return {"ready": get_settings().can_email}


@router.post("/reset-email")
def send_reset_email(body: LinkEmail, _: str = Depends(require_user)) -> dict:
    return send_link(
        body.email,
        "Choose a new OwnerPilot password",
        "Hi,\n\nOpen this link to choose a new password. It works for one hour:\n\n"
        f"{body.url}\n\n"
        "If you did not ask for this, ignore this email. Your password stays the "
        "same.\n\nOwnerPilot\n",
    )


@router.post("/confirm-email")
def send_confirm_email(body: LinkEmail, _: str = Depends(require_user)) -> dict:
    return send_link(
        body.email,
        "Confirm your email for OwnerPilot",
        "Hi,\n\nOpen this link to confirm your email and start. It works for one "
        f"day:\n\n{body.url}\n\n"
        "If you did not create an account, ignore this email. Without the link "
        "nobody can use it.\n\nOwnerPilot\n",
    )


@router.delete("")
def delete_account(user: str = Depends(require_user)) -> dict[str, bool]:
    """Delete the person's businesses and everything in them, all or nothing."""
    with connection() as conn:
        if not exists(conn, "public.workspace_members"):
            return {"ok": True}
        own = [
            row["id"]
            for row in conn.execute(
                """
                select workspace_id as id from workspace_members m
                where user_id = %s and role = 'owner' and not exists (
                    select 1 from workspace_members o
                    where o.workspace_id = m.workspace_id and o.user_id <> m.user_id)
                """,
                (user,),
            )
        ]
        if own:
            if exists(conn, "work.plans"):
                stop_paying(conn, own)
            delete_procurement(conn, own)
            # Every other business table is deleted together with its workspace.
            conn.execute("delete from business_workspaces where id = any(%s)", (own,))
        conn.execute("delete from workspace_members where user_id = %s", (user,))
    for workspace in own:
        folder = rfq_settings().storage_root.resolve() / str(workspace)
        if folder.is_dir():
            shutil.rmtree(folder)
    logger.info("Deleted an account with %s businesses.", len(own))
    return {"ok": True}


def exists(conn: psycopg.Connection[dict[str, Any]], table: str) -> bool:
    return bool(
        conn.execute("select to_regclass(%s) as found", (table,)).fetchone()["found"]
    )


# Rows without their own workspace, and how to find them through their parent.
CHILDREN = {
    "rfq_document_pages": ("document_id", "rfq_documents"),
    "catalog_match_reviews": ("run_id", "catalog_match_runs"),
    "quote_versions": ("quote_id", "quote_drafts"),
    "procurement_agent_finalizations": ("run_id", "procurement_agent_runs"),
    "procurement_agent_model_calls": ("run_id", "procurement_agent_runs"),
    "procurement_agent_tool_calls": ("run_id", "procurement_agent_runs"),
}


def delete_procurement(
    conn: psycopg.Connection[dict[str, Any]], workspaces: list
) -> None:
    """Procurement history cannot be changed, except when its owner leaves.

    Its triggers are off only inside this transaction, and nobody else can write to
    those tables until it ends.
    """
    if not exists(conn, "procurement.rfqs"):
        return
    parents = [
        row["name"]
        for row in conn.execute(
            """
            select c.table_name as name from information_schema.columns c
            where c.table_schema = 'procurement' and c.column_name = 'workspace_id'
            order by 1
            """
        )
    ]
    used = " union all ".join(
        f"select 1 as x from procurement.{table} where workspace_id = any(%(ids)s)"
        for table in parents
    )
    if not conn.execute(
        f"select 1 from ({used}) t limit 1", {"ids": workspaces}
    ).fetchone():
        return
    protected = [
        row["name"]
        for row in conn.execute(
            """
            select distinct tgrelid::regclass::text as name from pg_trigger t
            join pg_class c on c.oid = t.tgrelid
            join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'procurement' and not t.tgisinternal order by 1
            """
        )
    ]
    for table in protected:
        conn.execute(f"alter table {table} disable trigger user")
    # One statement, because these tables point at each other in circles and the
    # database checks that only at the end of a statement.
    deletes = [
        f"delete from procurement.{table} where {column} in "
        f"(select id from procurement.{parent} where workspace_id = any(%(ids)s))"
        for table, (column, parent) in CHILDREN.items()
    ] + [
        f"delete from procurement.{table} where workspace_id = any(%(ids)s)"
        for table in parents
    ]
    steps = ", ".join(f"d{n} as ({sql})" for n, sql in enumerate(deletes))
    conn.execute(f"with {steps} select 1", {"ids": workspaces})
    for table in protected:
        conn.execute(f"alter table {table} enable trigger user")
