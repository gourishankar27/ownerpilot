"""No business route may answer without a signed-in user. Needs no database."""

import re

import pytest
from fastapi.routing import APIRoute
from fastapi.testclient import TestClient

from api.main import app, dashboard
from conftest import authorization


def api_routes(routes=None):
    for route in app.routes if routes is None else routes:
        if isinstance(route, APIRoute):
            yield route
        elif hasattr(route, "original_router"):
            yield from api_routes(route.original_router.routes)


ROUTES = sorted(
    {
        (method, re.sub(r"\{[^}]+\}", "00000000-0000-0000-0000-000000000000", r.path))
        for r in api_routes()
        for method in r.methods
        if r.path != "/health"
    }
)


def test_routes_were_found():
    paths = {path for _, path in ROUTES}
    assert {"/api/dashboard", "/api/quick-add/expenses", "/api/rfqs"} <= paths
    assert all(path.startswith("/api/") for path in paths)


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as value:
        yield value


@pytest.mark.parametrize("method,path", ROUTES)
def test_signed_out_requests_are_refused(client, method, path):
    assert client.request(method, path).status_code == 401


def test_health_stays_public(client):
    assert client.get("/health").status_code == 200


@pytest.mark.parametrize(
    "headers",
    [
        {"Authorization": "Bearer nonsense"},
        authorization("GET", "/api/documents", None, "user"),
        authorization("POST", "/api/dashboard", None, "user"),
        authorization("GET", "/api/dashboard", None, ""),
        authorization("GET", "/api/dashboard", None, "user", expired=True),
    ],
    ids=["malformed", "other-path", "other-method", "no-user", "expired"],
)
def test_bad_tokens_are_refused(client, headers):
    assert client.get("/api/dashboard", headers=headers).status_code == 401


def test_signed_in_user_is_accepted(client, monkeypatch):
    monkeypatch.setitem(dashboard.__globals__, "load_dashboard", lambda: {"ok": True})
    headers = authorization("GET", "/api/dashboard", None, "user")
    assert client.get("/api/dashboard", headers=headers).json() == {"ok": True}


def test_user_token_does_not_open_workspace_routes(client):
    headers = authorization("GET", "/api/rfqs", None, "user")
    assert client.get("/api/rfqs", headers=headers).status_code == 401
