"""The `work` schema: its migrations, and one transaction per request."""

from collections.abc import Iterator
from dataclasses import dataclass
from datetime import date, datetime
import hashlib
from pathlib import Path
from typing import Annotated, Any
from zoneinfo import ZoneInfo

from fastapi import Depends
import psycopg

from api.rfq.auth import require_user
from api.rfq.db import connection
from api.services.demo_data import ensure_user_workspace, prepare_database

_migrated: set[str] = set()


def migrate() -> None:
    """Apply missing migrations. Released files are never edited, only added."""
    prepare_database()
    with connection() as conn:
        conn.execute("select pg_advisory_xact_lock(184255704)")
        conn.execute("create schema if not exists work")
        conn.execute(
            "create table if not exists work.schema_migrations(name text primary key, sha256 text not null, applied_at timestamptz not null default now())"
        )
        applied = {
            row["name"]: row["sha256"]
            for row in conn.execute("select name, sha256 from work.schema_migrations")
        }
        for path in sorted((Path(__file__).parent / "migrations").glob("*.sql")):
            sql = path.read_text(encoding="utf-8")
            digest = hashlib.sha256(sql.encode()).hexdigest()
            if path.name in applied:
                if applied[path.name] != digest:
                    raise RuntimeError(f"Released migration {path.name} was edited.")
                continue
            conn.execute(sql)
            conn.execute(
                "insert into work.schema_migrations(name, sha256) values (%s, %s)",
                (path.name, digest),
            )


@dataclass(frozen=True)
class Account:
    """The signed-in person's business. Every query must filter on `workspace`."""

    conn: psycopg.Connection[dict[str, Any]]
    workspace: str
    business_name: str

    def today(self) -> date:
        """Today where the person is, not where the server is."""
        row = self.one(
            "select time_zone from work.profiles where workspace_id = %s",
            self.workspace,
        )
        zone = row["time_zone"] if row else "America/New_York"
        return datetime.now(ZoneInfo(zone)).date()

    def one(self, sql: str, *params: Any) -> dict[str, Any] | None:
        return self.conn.execute(sql, params).fetchone()

    def all(self, sql: str, *params: Any) -> list[dict[str, Any]]:
        return self.conn.execute(sql, params).fetchall()


def ready() -> None:
    """Make sure the tables are there, once for each database."""
    from api.config import get_settings

    url = get_settings().database_url
    if url not in _migrated:
        migrate()
        _migrated.add(url)


def account(user: str = Depends(require_user)) -> Iterator[Account]:
    ready()
    with connection() as conn:
        workspace = ensure_user_workspace(conn.cursor(), user)
        yield Account(conn, str(workspace["id"]), workspace["name"])


# "function" saves before the answer goes out, so the next page already sees it and
# a save that fails is never reported as done.
Me = Annotated[Account, Depends(account, scope="function")]
