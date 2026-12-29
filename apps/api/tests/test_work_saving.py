"""An answer of "saved" means it really is saved."""

from contextlib import contextmanager

import pytest
from fastapi.testclient import TestClient

from work import JOB, Person

pytestmark = pytest.mark.integration


def test_a_save_that_fails_at_the_end_is_not_reported_as_done(ann, monkeypatch):
    from api.work import db

    real = db.connection

    @contextmanager
    def breaks_when_saving():
        with real() as conn:
            yield conn
            raise RuntimeError("The database went away.")

    monkeypatch.setattr(db, "connection", breaks_when_saving)
    careful = TestClient(ann.client.app, raise_server_exceptions=False)
    assert Person(careful, ann.user).send("POST", "/jobs", JOB).status_code == 500
    monkeypatch.setattr(db, "connection", real)
    assert ann.get("/jobs") == []
