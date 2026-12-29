"""The first requests to a brand-new database arrive together and must all work."""

from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import psycopg
import pytest

pytestmark = pytest.mark.integration


def test_first_requests_can_prepare_an_empty_database_together(database, monkeypatch):
    from api.config import get_settings
    from api.services import demo_data

    name = f"first_run_test_{uuid4().hex}"
    base = database.rsplit("/", 1)[0]
    with psycopg.connect(database, autocommit=True) as admin:
        admin.execute(f"create database {name}")
        try:
            monkeypatch.setattr(get_settings(), "database_url", f"{base}/{name}")
            with ThreadPoolExecutor(8) as pool:
                list(pool.map(lambda _: demo_data.prepare_database(), range(8)))
        finally:
            admin.execute(f"drop database {name} with (force)")
