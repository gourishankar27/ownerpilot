"""Deposits, payments, who still owes money, and reminder emails."""

from datetime import date, datetime, timedelta
import os
import smtplib

import pytest

from work import JOB, PROFILE

pytestmark = pytest.mark.integration

QUOTE = {
    "customerName": "Sam",
    "customerEmail": "sam@example.test",
    "customerPhone": "",
    "workDate": None,
    "includes": ["Parts and labor"],
    "depositCents": 10000,
    "validUntil": "2027-01-15",
}


def new_job(person, **changes):
    return f"/jobs/{person.post('/jobs', {**JOB, **changes})['id']}"


def make_late(job, days):
    """Move an invoice back in time, as if it was made long ago."""
    from api.rfq.db import connection

    with connection() as conn:
        conn.execute(
            """
            update work.invoices i set issued_on = d.day - 7, due_on = d.day
            from (select (now() at time zone 'America/Chicago')::date - %s::int as day) d
            where job_id = %s
            """,
            (days, job.split("/")[-1]),
        )


def test_deposit_then_the_rest(ann):
    job = new_job(ann)
    ann.post(f"{job}/quote", QUOTE)
    ann.post(f"{job}/quote/sent")
    assert ann.get(job)["owed"] is None

    working = ann.post(f"{job}/stage", {"stage": "working"})
    assert working["owed"] == {
        "kind": "deposit",
        "cents": 10000,
        "dueOn": None,
        "daysLate": 0,
    }
    part = ann.post(f"{job}/payments", {"cents": 4000})
    assert part["owed"]["cents"] == 6000 and part["paidCents"] == 4000
    assert ann.post(f"{job}/payments", {"cents": 6000})["owed"] is None

    invoiced = ann.post(f"{job}/invoice", {})
    assert invoiced["owed"]["kind"] == "invoice"
    assert invoiced["owed"]["cents"] == 30000
    assert invoiced["owed"]["dueOn"] == invoiced["invoice"]["dueOn"]
    paid = ann.post(f"{job}/payments", {"cents": 30000})
    assert paid["owed"] is None and paid["paidCents"] == 40000
    too_much = ann.send("POST", f"{job}/payments", {"cents": 1})
    assert too_much.status_code == 422 and "paid in full" in too_much.text

    removed = ann.delete(f"{job}/payments/{paid['payments'][-1]['id']}")
    assert removed["owed"]["cents"] == 30000


def test_the_invoice_shows_what_is_paid(ann):
    from test_work_papers import pdf_text

    job = new_job(ann)
    ann.post(f"{job}/payments", {"cents": 10000})
    ann.post(f"{job}/invoice", {})
    text = pdf_text(ann, f"{job}/invoice/pdf")
    for part in ["$400.00", "Paid so far", "$100.00", "Amount due", "$300.00"]:
        assert part in text


def test_payment_rules(ann):
    job = new_job(ann)
    for body in [
        {"cents": 40001},
        {"cents": 0},
        {"cents": 100, "paidOn": (date.today() + timedelta(days=3)).isoformat()},
    ]:
        assert ann.send("POST", f"{job}/payments", body).status_code == 422
    paid = ann.post(f"{job}/payments", {"cents": 20000, "paidOn": "2026-01-02"})
    assert paid["stage"] == "working"
    assert paid["payments"][0]["paidOn"] == "2026-01-02"
    lower = ann.send("POST", job, {**JOB, "priceCents": 19999})
    assert lower.status_code == 409
    assert ann.send("POST", f"{job}/stage", {"stage": "lost"}).status_code == 409


def test_late_invoices_say_how_late(ann):
    job = new_job(ann)
    ann.post(f"{job}/invoice", {})
    assert ann.get(job)["owed"]["daysLate"] == 0
    make_late(job, 0)
    assert ann.get(job)["owed"]["daysLate"] == 0
    make_late(job, 3)
    assert ann.get("/jobs")[0]["owed"]["daysLate"] == 3


def test_another_account_is_refused(ann, bob):
    job = new_job(ann)
    ann.post(f"{job}/invoice", {})
    payment = ann.post(f"{job}/payments", {"cents": 100})["payments"][0]["id"]
    for method, path, body in [
        ("POST", "payments", {"cents": 100}),
        ("DELETE", f"payments/{payment}", None),
        ("POST", "reminders", {"autoRemind": False}),
    ]:
        assert bob.send(method, f"{job}/{path}", body).status_code == 404
    # A payment id only works together with its own job.
    other = new_job(bob)
    bob.delete(f"{other}/payments/{payment}")
    assert ann.get(job)["paidCents"] == 100


@pytest.fixture
def mail(monkeypatch):
    """Turns email on, at a time of day when reminders go out."""
    from api.config import get_settings
    from api.work import reminders

    monkeypatch.setenv("SMTP_HOST", "mail.example.test")
    monkeypatch.setenv("MAIL_FROM", "OwnerPilot <reminders@example.test>")
    monkeypatch.setenv("DATABASE_URL", os.environ["RFQ_TEST_DATABASE_URL"])
    get_settings.cache_clear()
    monkeypatch.setattr(reminders, "HOURS", range(24))
    yield reminders
    monkeypatch.undo()
    get_settings.cache_clear()


def late_job(person, days=1):
    job = new_job(person)
    person.post(f"{job}/quote", QUOTE)
    person.post(f"{job}/invoice", {})
    person.post(f"{job}/invoice/sent")
    person.post(
        f"{job}/reminders",
        {"autoRemind": True, "customerEmail": "sam@example.test"},
    )
    make_late(job, days)
    return job


def test_reminders_go_out_once_and_stop_when_paid(ann, mail):
    title = f"Brakes {datetime.now().timestamp()}"
    box = []

    def send(message, settings):
        if title in message["Subject"]:
            box.append(message)

    job = late_job(ann)
    ann.post(job, {**JOB, "title": title})
    mail.run(send)
    mail.run(send)
    assert len(box) == 1
    message = box[0]
    assert message["To"] == "sam@example.test"
    assert message["Reply-To"] == PROFILE["email"]
    assert message["From"] == "Rosa's Garage <reminders@example.test>"
    body = message.get_body().get_content()
    assert "$400.00" in body and "Hi Sam," in body
    assert next(message.iter_attachments()).get_filename() == "Invoice-INV-1001.pdf"
    assert ann.get(job)["invoice"]["lastReminderAt"]

    make_late(job, 8)
    mail.run(send)
    assert len(box) == 2
    ann.post(f"{job}/payments", {"cents": 40000})
    make_late(job, 20)
    mail.run(send)
    assert len(box) == 2


def test_a_failed_email_is_tried_again(ann, mail):
    title = f"Oil {datetime.now().timestamp()}"
    ann.post(late_job(ann), {**JOB, "title": title})
    tries = []

    def send(message, settings):
        if title in message["Subject"]:
            tries.append(message)
            if len(tries) == 1:
                raise smtplib.SMTPServerDisconnected("gone")

    for _ in range(3):
        mail.run(send)
    assert len(tries) == 2


def test_reminders_go_to_one_address(ann, mail):
    job = new_job(ann)
    ann.post(f"{job}/invoice", {})
    for email in [
        "",
        "sam",
        "a@example.test, b@example.test",
        "a@b.test\nBcc: c@d.test",
    ]:
        body = {"autoRemind": True, "customerEmail": email}
        assert ann.send("POST", f"{job}/reminders", body).status_code == 422, email


def test_no_reminder_without_a_reason(ann, mail):
    title = f"Tires {datetime.now().timestamp()}"
    box = []

    def send(message, settings):
        if title in message["Subject"]:
            box.append(message)

    due_today, unsent, turned_off = (late_job(ann, days) for days in (0, 5, 5))
    for job in (due_today, unsent, turned_off):
        ann.post(job, {**JOB, "title": title})
    ann.post(
        f"{turned_off}/reminders",
        {"autoRemind": False, "customerEmail": "sam@example.test"},
    )
    from api.rfq.db import connection

    with connection() as conn:
        conn.execute(
            "update work.invoices set sent_at = null where job_id = %s",
            (unsent.split("/")[-1],),
        )
    mail.run(send)
    assert box == []


def test_reminders_need_email_to_be_set_up(ann):
    job = new_job(ann)
    ann.post(f"{job}/invoice", {})
    assert ann.get("/profile")["canEmail"] is False
    refused = ann.send(
        "POST",
        f"{job}/reminders",
        {"autoRemind": True, "customerEmail": "sam@example.test"},
    )
    assert refused.status_code == 409


def test_deliver_uses_encryption(monkeypatch):
    from email.message import EmailMessage

    from api.config import Settings
    from api.work.reminders import deliver

    calls = []

    class Server:
        def __init__(self, host, port, timeout):
            calls.append((host, port))

        def __enter__(self):
            return self

        def __exit__(self, *_):
            pass

        def __getattr__(self, name):
            return lambda *args: calls.append(name)

    monkeypatch.setattr(smtplib, "SMTP", Server)
    deliver(
        EmailMessage(),
        Settings(smtp_host="mail.example.test", smtp_username="u", smtp_password="p"),
    )
    assert calls == [
        ("mail.example.test", 587),
        "starttls",
        "login",
        "send_message",
    ]
