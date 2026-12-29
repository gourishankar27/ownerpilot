"""Priced jobs and products are kept, changed and private."""

from uuid import uuid4

import pytest

from work import JOB, PRODUCT

pytestmark = pytest.mark.integration

KINDS = [
    ("/jobs", JOB, {"title": "Brakes and oil", "costs": [], "priceCents": 45000}),
    ("/products", PRODUCT, {"name": "Big candle", "costs": [], "priceCents": 3199}),
]


@pytest.mark.parametrize("path,body,change", KINDS)
def test_saved_changed_and_deleted(ann, path, body, change):
    saved = ann.post(path, body)
    assert {key: saved[key] for key in body} == body
    item = f"{path}/{saved['id']}"
    assert ann.get(item) == saved
    assert ann.get(path) == [saved]

    changed = ann.post(item, {**body, **change})
    assert {key: changed[key] for key in body} == {**body, **change}
    assert ann.get(path) == [changed]

    ann.delete(item)
    assert ann.get(path) == []
    assert ann.send("GET", item).status_code == 404


@pytest.mark.parametrize("path,body,change", KINDS)
def test_another_account_cannot_see_or_change_it(ann, bob, path, body, change):
    saved = ann.post(path, body)
    item = f"{path}/{saved['id']}"
    assert bob.get(path) == []
    assert bob.send("GET", item).status_code == 404
    assert bob.send("POST", item, {**body, **change}).status_code == 404
    assert bob.send("DELETE", item).status_code == 404
    assert ann.get(item) == saved


@pytest.mark.parametrize(
    "path,body",
    [
        ("/jobs", {**JOB, "title": " "}),
        ("/jobs", {**JOB, "priceCents": -1}),
        ("/jobs", {**JOB, "costs": [{"label": "", "cents": 5}]}),
        ("/products", {**PRODUCT, "feeBps": 9500}),
        ("/products", {**PRODUCT, "marketplace": "unknown"}),
    ],
)
def test_wrong_input_is_refused(ann, path, body):
    assert ann.send("POST", path, body).status_code == 422
    assert ann.get(path) == []


def test_unknown_ids_are_not_found(ann):
    assert ann.send("GET", f"/jobs/{uuid4()}").status_code == 404
    assert ann.send("GET", "/jobs/not-an-id").status_code == 422
