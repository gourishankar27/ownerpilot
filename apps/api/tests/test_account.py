"""Deleting an account removes everything of that person, and nothing else."""

import pytest

from conftest import authorization
from test_procurement_integration import catalog_fixture, commercial_flow, create  # noqa: F401
from work import JOB, PRODUCT

pytestmark = pytest.mark.integration


def call(client, method, path, user, body=None):
    return client.request(
        method, path, json=body, headers=authorization(method, path, None, user)
    )


def rows_of(workspace):
    """Every table that still holds something of a workspace."""
    from api.rfq.db import connection

    with connection() as conn:
        tables = conn.execute(
            """
            select format('%I.%I', table_schema, table_name) as name
            from information_schema.columns
            where column_name = 'workspace_id' and table_schema in
                ('public', 'work', 'procurement')
            """
        ).fetchall()
        return [
            table["name"]
            for table in tables
            if conn.execute(
                f"select 1 from {table['name']} where workspace_id = %s limit 1",
                (workspace,),
            ).fetchone()
        ]


def test_everything_is_deleted_for_one_person_only(ann, bob, api):
    client, workspace, _, user = api
    ann.post("/jobs", JOB)
    ann.post("/products", PRODUCT)
    kept = bob.post("/jobs", JOB)["id"]
    assert "work.jobs" in rows_of(workspace)
    assert call(client, "DELETE", "/api/account", user).status_code == 200
    assert rows_of(workspace) == []
    assert ann.send("GET", "/profile").status_code == 404
    assert bob.get(f"/jobs/{kept}")["title"] == JOB["title"]
    # Asking twice is fine.
    assert call(client, "DELETE", "/api/account", user).status_code == 200


def test_procurement_history_is_deleted_too(commercial_flow):  # noqa: F811
    api, request, rfq, *_ = commercial_flow
    client, workspace, _, user = api
    quote = create(commercial_flow)
    for step in ("submit", "approve"):
        body = {
            "revision": quote["revision"],
            "reason": "Review commercial sources",
            "inputs_reviewed": True,
        }
        answer = request("POST", f"/api/quotes/{quote['id']}/{step}", json=body)
        assert answer.status_code == 200, answer.text
        quote = answer.json()
    assert "procurement.quote_drafts" in rows_of(workspace)
    assert call(client, "DELETE", "/api/account", user).status_code == 200
    assert rows_of(workspace) == []

    # The history of everyone else is still protected.
    from api.rfq.db import connection

    with connection() as conn:
        off = conn.execute(
            """
            select tgname from pg_trigger t join pg_class c on c.oid = t.tgrelid
            join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'procurement' and not tgisinternal and tgenabled <> 'O'
            """
        ).fetchall()
    assert off == []


def test_a_shared_business_stays_for_the_others(ann, api):
    from api.rfq.db import connection

    client, workspace, _, user = api
    with connection() as conn:
        conn.execute(
            "insert into workspace_members(workspace_id, user_id, role) values (%s, 'partner', 'editor')",
            (workspace,),
        )
    ann.post("/jobs", JOB)
    assert call(client, "DELETE", "/api/account", user).status_code == 200
    assert "work.jobs" in rows_of(workspace)
    assert ann.send("GET", "/profile").status_code == 404


def test_only_the_web_server_can_ask(api):
    client = api[0]
    for method, path in [
        ("DELETE", "/api/account"),
        ("GET", "/api/account/mail"),
        ("POST", "/api/account/reset-email"),
        ("POST", "/api/account/confirm-email"),
    ]:
        assert client.request(method, path).status_code == 401


@pytest.mark.parametrize("kind", ["reset", "confirm"])
def test_emails_with_a_link(api, monkeypatch, kind):
    from api import account
    from api.config import Settings

    client, _, _, user = api
    body = {"email": "rosa@example.test", "url": "https://app.example.test/reset/abc"}
    path = f"/api/account/{kind}-email"
    assert call(client, "POST", path, user, body).status_code == 503

    sent = []
    settings = Settings(smtp_host="mail.example.test", mail_from="a@example.test")
    monkeypatch.setattr(account, "get_settings", lambda: settings)
    monkeypatch.setattr(account, "deliver", lambda mail, _: sent.append(mail))
    assert call(client, "POST", path, user, body).status_code == 200
    assert sent[0]["To"] == "rosa@example.test"
    assert body["url"] in sent[0].get_content()
