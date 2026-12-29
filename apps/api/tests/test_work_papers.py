"""A priced job becomes a quote, then an invoice, and each has a PDF."""

from datetime import date, timedelta
from io import BytesIO

import pytest
from pypdf import PdfReader

from work import JOB, PROFILE

pytestmark = pytest.mark.integration

QUOTE = {
    "customerName": "Sam O'Neil",
    "customerEmail": "sam@example.test",
    "customerPhone": "",
    "workDate": "2027-02-03",
    "includes": ["Parts and labor", "Test drive"],
    "depositCents": 10000,
    "validUntil": "2027-01-15",
}


def new_job(person, **changes):
    return f"/jobs/{person.post('/jobs', {**JOB, **changes})['id']}"


def pdf_text(person, path):
    response = person.send("GET", path)
    assert response.status_code == 200, response.text
    assert response.headers["content-type"] == "application/pdf"
    pages = PdfReader(BytesIO(response.content)).pages
    return " ".join(" ".join(page.extract_text() for page in pages).split())


def test_quote_then_invoice(ann):
    job = new_job(ann)
    quoted = ann.post(f"{job}/quote", QUOTE)
    assert quoted["stage"] == "priced"
    assert quoted["quote"] == {
        "number": "Q-1001",
        "depositCents": 10000,
        "validUntil": "2027-01-15",
        "sentAt": None,
    }
    sent = ann.post(f"{job}/quote/sent")
    assert sent["stage"] == "quoted" and sent["quote"]["sentAt"]

    text = pdf_text(ann, f"{job}/quote/pdf")
    for part in [
        "Rosa's Garage",
        "Q-1001",
        "Sam O'Neil",
        "Parts and labor",
        "February 3, 2027",
        "January 15, 2027",
        "$400.00",
        "$100.00",
    ]:
        assert part in text
    # The customer must never see costs or hourly pay.
    assert "165" not in text and "60.00" not in text

    invoiced = ann.post(f"{job}/invoice", {})
    invoice = invoiced["invoice"]
    assert invoiced["stage"] == "working"
    assert invoice["number"] == "INV-1001" and invoice["totalCents"] == 40000
    issued = date.fromisoformat(invoice["issuedOn"])
    assert date.fromisoformat(invoice["dueOn"]) == issued + timedelta(days=7)
    assert "INV-1001" in pdf_text(ann, f"{job}/invoice/pdf")


def test_changing_a_quote_keeps_its_number_and_the_next_one_goes_up(ann):
    first, second = new_job(ann), new_job(ann)
    ann.post(f"{first}/quote", QUOTE)
    assert ann.post(f"{first}/quote", QUOTE)["quote"]["number"] == "Q-1001"
    assert ann.post(f"{second}/quote", QUOTE)["quote"]["number"] == "Q-1002"


def test_an_invoice_keeps_what_it_said(ann):
    job = new_job(ann)
    ann.post(f"{job}/quote", QUOTE)
    ann.post(f"{job}/invoice", {})
    ann.post("/profile", {**PROFILE, "businessName": "New Name"})
    assert "Rosa's Garage" in pdf_text(ann, f"{job}/invoice/pdf")
    refused = ann.send("POST", job, {**JOB, "priceCents": 50000})
    assert refused.status_code == 409

    cancelled = ann.delete(f"{job}/invoice")
    assert cancelled["invoice"] is None
    assert ann.post(job, {**JOB, "priceCents": 50000})["priceCents"] == 50000


def test_due_date_can_move_but_not_before_the_invoice(ann):
    job = new_job(ann)
    invoice = ann.post(f"{job}/invoice", {})["invoice"]
    later = (date.fromisoformat(invoice["issuedOn"]) + timedelta(days=30)).isoformat()
    moved = ann.post(f"{job}/invoice", {"dueOn": later})["invoice"]
    assert moved == {**invoice, "dueOn": later}
    assert (
        ann.send("POST", f"{job}/invoice", {"dueOn": "2020-01-01"}).status_code == 422
    )


def test_a_sample_does_not_use_a_number(ann):
    sample = new_job(ann, isSample=True)
    ann.post(f"{sample}/quote", QUOTE)
    assert ann.post(f"{sample}/invoice", {})["invoice"]["number"] == "INV-SAMPLE"
    assert "This is a sample" in pdf_text(ann, f"{sample}/invoice/pdf")
    assert ann.post(f"{new_job(ann)}/invoice", {})["invoice"]["number"] == "INV-1001"


def test_long_work_runs_onto_more_pages(ann):
    job = new_job(ann, title="Everything " * 14)
    lines = [f"Line {n} " + "with many words " * 11 for n in range(30)]
    ann.post(f"{job}/quote", {**QUOTE, "includes": lines})
    response = ann.send("GET", f"{job}/quote/pdf")
    pages = PdfReader(BytesIO(response.content)).pages
    assert len(pages) > 1
    assert "Line 29" in " ".join(page.extract_text() for page in pages)
    assert "$400.00" in pages[-1].extract_text()


def test_a_deposit_cannot_be_more_than_the_price(ann):
    body = {**QUOTE, "depositCents": 40001}
    assert ann.send("POST", f"{new_job(ann)}/quote", body).status_code == 422


def test_stages(ann):
    job = new_job(ann)
    ann.post(f"{job}/quote", QUOTE)
    ann.post(f"{job}/quote/sent")
    assert ann.post(f"{job}/stage", {"stage": "lost"})["stage"] == "lost"
    assert ann.post(f"{job}/quote/sent")["stage"] == "quoted"
    assert ann.post(f"{job}/stage", {"stage": "working"})["stage"] == "working"
    ann.post(f"{job}/invoice", {})
    assert ann.send("POST", f"{job}/stage", {"stage": "lost"}).status_code == 409


def test_another_account_is_refused(ann, bob):
    job = new_job(ann)
    ann.post(f"{job}/quote", QUOTE)
    ann.post(f"{job}/invoice", {})
    for method, path, body in [
        ("POST", "quote", QUOTE),
        ("POST", "quote/sent", None),
        ("GET", "quote/pdf", None),
        ("POST", "invoice", {}),
        ("POST", "invoice/sent", None),
        ("GET", "invoice/pdf", None),
        ("DELETE", "invoice", None),
        ("POST", "stage", {"stage": "lost"}),
    ]:
        assert bob.send(method, f"{job}/{path}", body).status_code == 404, path
    assert ann.get(job)["invoice"]["number"] == "INV-1001"
