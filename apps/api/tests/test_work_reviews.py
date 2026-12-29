"""Only customers write reviews, and only what the owner shows is public."""

import pytest

from test_work_cards import CARD
from work import JOB, Person

pytestmark = pytest.mark.integration

NOW = "2026-01-01T00:00:00Z"
WORDS = {"stars": 5, "words": "Fast and fair.", "name": "Sam P."}


def show(person, job, shown=True):
    at = person.get("/reviews")[0]["writtenAt"]
    person.post(f"/reviews/{job}", {"shown": shown, "writtenAt": at})


@pytest.fixture
def visitor(api):
    return Person(api[0], "visitor")


@pytest.fixture
def job(ann):
    made = ann.post("/jobs", {**JOB, "title": "Brakes for Sam"})["id"]
    ann.post(f"/jobs/{made}/finish", {"costs": [], "minutes": 60})
    return made


@pytest.fixture
def link(ann, job):
    return f"/public/reviews/{ann.post(f'/jobs/{job}/review')['token']}"


@pytest.fixture
def page(ann, visitor):
    slug = ann.post("/card", CARD)["slug"]
    ann.post("/card/share", {"shared": True})
    return lambda: visitor.get(f"/public/cards/{slug}")["reviews"]


def test_only_a_finished_real_job_gets_a_link(ann, bob, job):
    open_job = ann.post("/jobs", JOB)["id"]
    assert ann.send("POST", f"/jobs/{open_job}/review").status_code == 409
    sample = ann.post("/jobs", {**JOB, "isSample": True})["id"]
    ann.post(f"/jobs/{sample}/finish", {"costs": [], "minutes": 60})
    assert ann.send("POST", f"/jobs/{sample}/review").status_code == 409
    assert bob.send("POST", f"/jobs/{job}/review").status_code == 404
    first = ann.post(f"/jobs/{job}/review")
    assert len(first["token"]) == 24
    assert ann.post(f"/jobs/{job}/review") == first


def test_a_review_is_public_only_when_the_owner_shows_it(ann, visitor, job, link, page):
    seen = visitor.get(link)
    assert seen == {
        "trade": "mech",
        "businessName": "Rosa's Garage",
        "jobTitle": "Brakes for Sam",
        "stars": None,
        "words": "",
        "name": "",
        "isOwner": False,
    }
    assert (
        ann.send(
            "POST", f"/reviews/{job}", {"shown": True, "writtenAt": NOW}
        ).status_code
        == 409
    )
    visitor.post(link, WORDS)
    (review,) = ann.get("/reviews")
    assert (review["stars"], review["shown"]) == (5, None)
    assert page() == []
    show(ann, job)
    (shown,) = page()
    # The job and the name in the owner's customer list stay private.
    assert shown.pop("writtenOn")
    assert shown == WORDS
    show(ann, job, False)
    assert page() == []


def test_changed_words_wait_for_the_owner_again(ann, visitor, job, link, page):
    visitor.post(link, WORDS)
    show(ann, job)
    read = ann.get("/reviews")[0]["writtenAt"]
    visitor.post(link, {**WORDS, "stars": 1, "words": "Changed my mind."})
    assert page() == []
    assert ann.get("/reviews")[0]["shown"] is None
    old = {"shown": True, "writtenAt": read}
    assert ann.send("POST", f"/reviews/{job}", old).status_code == 409
    assert visitor.delete(link)["stars"] is None
    assert ann.get("/reviews")[0]["words"] == ""


def test_the_owner_cannot_write_one(ann, bob, link):
    assert ann.get(link)["isOwner"] is True
    assert ann.send("POST", link, WORDS).status_code == 403
    assert ann.send("DELETE", link).status_code == 403
    # Someone else with an account can be a customer.
    assert bob.post(link, WORDS)["stars"] == 5


def test_other_people_cannot_touch_it(ann, bob, visitor, job, link):
    visitor.post(link, WORDS)
    assert bob.get("/reviews") == []
    assert (
        bob.send(
            "POST", f"/reviews/{job}", {"shown": True, "writtenAt": NOW}
        ).status_code
        == 404
    )
    assert bob.send("DELETE", f"/reviews/{job}").status_code == 404
    assert visitor.send("GET", "/public/reviews/wrong").status_code == 404
    assert visitor.send("POST", "/public/reviews/wrong", WORDS).status_code == 404


def test_a_deleted_review_or_job_ends_the_link(ann, visitor, job, link):
    ann.delete(f"/reviews/{job}")
    assert visitor.send("GET", link).status_code == 404
    again = f"/public/reviews/{ann.post(f'/jobs/{job}/review')['token']}"
    assert again != link
    ann.delete(f"/jobs/{job}")
    assert visitor.send("GET", again).status_code == 404


@pytest.mark.parametrize("wrong", [{"stars": 0}, {"stars": 6}, {"name": " "}])
def test_wrong_reviews_are_refused(visitor, link, wrong):
    assert visitor.send("POST", link, {**WORDS, **wrong}).status_code == 422
