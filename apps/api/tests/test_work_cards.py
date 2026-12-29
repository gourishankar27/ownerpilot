"""The shared page shows what its owner typed for it, and nothing else."""

import pytest

from api.work.cards import new_slug
from work import JOB, PROFILE, Person

pytestmark = pytest.mark.integration

CARD = {
    "name": "Rosa's Garage",
    "headline": "Honest car repair",
    "area": "Austin, TX",
    "about": "Twenty years with cars.",
    "phone": "",
    "email": "",
    "services": [
        {"title": "Brakes", "kind": "from", "priceCents": 25000},
        {"title": "Something else", "kind": "ask", "priceCents": 0},
    ],
}


@pytest.fixture
def visitor(api):
    return Person(api[0], "visitor")


def test_a_page_is_private_until_it_is_shared(ann, visitor):
    assert ann.send("GET", "/card").status_code == 404
    assert ann.send("POST", "/card/share", {"shared": True}).status_code == 404
    card = ann.post("/card", CARD)
    assert card["shared"] is False
    path = f"/public/cards/{card['slug']}"
    assert visitor.send("GET", path).status_code == 404
    ann.post("/card/share", {"shared": True})
    assert visitor.get(path)["name"] == "Rosa's Garage"
    ann.post("/card/share", {"shared": False})
    assert visitor.send("GET", path).status_code == 404


def test_visitors_see_only_what_was_typed_for_the_page(ann, visitor):
    ann.post("/jobs", {**JOB, "title": "Secret job"})
    slug = ann.post("/card", CARD)["slug"]
    ann.post("/card/share", {"shared": True})
    # Exactly these, so a new field cannot slip out unnoticed.
    assert visitor.get(f"/public/cards/{slug}") == {
        **CARD,
        "trade": "mech",
        "reviews": [],
    }
    text = visitor.send("GET", f"/public/cards/{slug}").text
    for private in (PROFILE["email"], PROFILE["phone"], "Secret", "Sam"):
        assert private not in text


def test_changes_show_and_the_link_stays(ann, bob, visitor):
    slug = ann.post("/card", CARD)["slug"]
    ann.post("/card/share", {"shared": True})
    changed = ann.post("/card", {**CARD, "name": "Rosa and Daughter", "services": []})
    assert (changed["slug"], changed["shared"]) == (slug, True)
    assert visitor.get(f"/public/cards/{slug}")["services"] == []
    assert bob.send("GET", "/card").status_code == 404
    assert bob.post("/card", CARD)["slug"] != slug


def test_visitors_get_nothing_else(ann, visitor):
    ann.post("/card", CARD)
    assert visitor.send("GET", "/public/cards/rosas-garage").status_code == 404
    assert visitor.send("POST", "/public/cards/x", CARD).status_code in (404, 405)


@pytest.mark.parametrize(
    "wrong",
    [
        {"name": " "},
        {"email": "a@example.test, b@example.test"},
        {"services": [{"title": "Brakes", "kind": "fixed", "priceCents": 0}]},
        {"services": [{"title": "Brakes", "kind": "free", "priceCents": 0}]},
    ],
)
def test_wrong_pages_are_refused(ann, wrong):
    assert ann.send("POST", "/card", {**CARD, **wrong}).status_code == 422


def test_links_are_readable_and_hard_to_guess():
    slug = new_slug("Rosa’s Garage & Café")
    assert slug.startswith("rosas-garage-cafe-")
    assert slug != new_slug("Rosa’s Garage & Café")
    assert new_slug("食堂").startswith("page-")
    assert len(new_slug("x" * 160)) <= 48


def test_deleting_the_account_takes_the_page_away(ann, visitor):
    from conftest import authorization

    slug = ann.post("/card", CARD)["slug"]
    ann.post("/card/share", {"shared": True})
    headers = authorization("DELETE", "/api/account", None, ann.user)
    assert ann.client.delete("/api/account", headers=headers).status_code == 200
    assert visitor.send("GET", f"/public/cards/{slug}").status_code == 404
