"""The answers to the setup questions."""

import pytest

from conftest import authorization

pytestmark = pytest.mark.integration

ANSWERS = {
    "trade": "mech",
    "tradeLabel": "",
    "hourlyCents": 5000,
    "businessName": "Rosa's Garage",
    "email": "rosa@example.test",
    "phone": "555-0100",
}


@pytest.fixture
def call(api):
    client, _, _, user = api

    def send(method, path, body=None, user=user):
        full = f"/api/work{path}"
        return client.request(
            method,
            full,
            json=body,
            headers=authorization(method, full.split("?")[0], None, user),
        )

    return send


def test_setup_is_saved_and_can_be_changed(call):
    assert call("GET", "/profile").status_code == 404
    assert call("POST", "/profile", ANSWERS).json() == {**ANSWERS, "sells": "jobs"}
    assert call("GET", "/profile").json() == {**ANSWERS, "sells": "jobs"}

    seller = {**ANSWERS, "trade": "sell", "businessName": "Pine Street Candles"}
    call("POST", "/profile", seller)
    assert call("GET", "/profile").json() == {**seller, "sells": "products"}


def test_only_a_named_kind_of_work_is_kept_for_other(call):
    call("POST", "/profile", {**ANSWERS, "tradeLabel": "ignored"})
    assert call("GET", "/profile").json()["tradeLabel"] == ""
    call("POST", "/profile", {**ANSWERS, "trade": "other", "tradeLabel": "Dog walker"})
    assert call("GET", "/profile").json()["tradeLabel"] == "Dog walker"


@pytest.mark.parametrize(
    "wrong",
    [{"businessName": "  "}, {"hourlyCents": 0}, {"trade": "pirate"}],
)
def test_wrong_answers_are_refused(call, wrong):
    assert call("POST", "/profile", {**ANSWERS, **wrong}).status_code == 422


def test_another_account_does_not_see_it(call):
    call("POST", "/profile", ANSWERS)
    assert call("GET", "/profile", user="someone-else").status_code == 404
