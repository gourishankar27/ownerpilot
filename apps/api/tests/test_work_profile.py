"""The answers to the setup questions."""

import pytest

from work import PROFILE, Person

pytestmark = pytest.mark.integration


def test_setup_is_saved_and_can_be_changed(api):
    ann = Person(api[0], api[3])
    assert ann.send("GET", "/profile").status_code == 404
    saved = {
        **PROFILE,
        "sells": "jobs",
        "canEmail": False,
        "taxPercent": 25,
        "hasPlans": False,
        "locked": [],
    }
    assert ann.post("/profile", PROFILE) == saved
    assert ann.get("/profile") == saved

    seller = {**PROFILE, "trade": "sell", "businessName": "Pine Street Candles"}
    ann.post("/profile", seller)
    assert ann.get("/profile") == {
        **saved,
        **seller,
        "sells": "products",
    }


def test_only_a_named_kind_of_work_is_kept_for_other(ann):
    ann.post("/profile", {**PROFILE, "tradeLabel": "ignored"})
    assert ann.get("/profile")["tradeLabel"] == ""
    ann.post("/profile", {**PROFILE, "trade": "other", "tradeLabel": "Dog walker"})
    assert ann.get("/profile")["tradeLabel"] == "Dog walker"


@pytest.mark.parametrize(
    "wrong",
    [{"businessName": "  "}, {"hourlyCents": 0}, {"trade": "pirate"}],
)
def test_wrong_answers_are_refused(ann, wrong):
    assert ann.send("POST", "/profile", {**PROFILE, **wrong}).status_code == 422


def test_another_account_does_not_see_it(ann, api):
    assert Person(api[0], "someone-else").send("GET", "/profile").status_code == 404
