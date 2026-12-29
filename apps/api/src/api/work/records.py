"""The person's saved numbers, written out for the AI helper to read.

Everything it may say is worked out here first, so it only has to look things up.
Emails, phone numbers, notes, photos and samples are never included.
"""

from collections import Counter
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
import json
import re
from typing import Any
from zoneinfo import ZoneInfo

from .customers import list_customers
from .db import Account
from .jobs import list_jobs
from .miles import list_trips
from .models import Job, Product, Profile, Source, Totals
from .numbers import by_month, work_out_numbers
from .products import list_products
from .tax import work_out_tax

MOST_JOBS = 60
MOST_OTHERS = 40

WORK = {
    "chef": "Chef or caterer",
    "bar": "Bartender",
    "mech": "Mechanic",
    "dev": "Freelance developer",
    "sell": "Online seller",
    "clean": "Cleaner",
    "photo": "Photographer",
}
STAGES = {
    "priced": "priced, no quote sent",
    "quoted": "quote sent, waiting for a yes",
    "working": "they said yes, not finished",
    "done": "finished",
    "lost": "not going ahead",
}
OWED = {
    "deposit": "deposit, not paid yet",
    "invoice": "invoice, not fully paid",
    "job": "finished, no invoice sent",
}


def money(cents: int) -> str:
    size = f"{abs(cents) / 100:,.2f}".removesuffix(".00")
    return f"{'-' if cents < 0 else ''}${size}"


def hours(minutes: int) -> str:
    return f"{round(minutes / 60, 2):g} hours"


def day(value: date) -> str:
    return f"{value:%B} {value.day}, {value.year}"


def full(record: dict[str, Any]) -> dict[str, Any]:
    """Without the empty parts, so nobody pays to send them."""
    return {key: value for key, value in record.items() if value not in (None, "", [])}


def totals(item: Totals) -> dict[str, Any]:
    made = item.profit
    return full(
        {
            "jobs finished": item.jobs,
            "products sold": item.sold,
            "money in": money(made.income_cents),
            "fees": money(made.fee_cents) if made.fee_cents else None,
            "costs": money(made.cost_cents),
            "made": money(made.profit_cents),
            "time": hours(made.minutes),
            "made per hour": money(made.hourly_cents)
            if made.hourly_cents is not None
            else None,
        }
    )


def job_record(ref: str, job: Job, zone: ZoneInfo) -> dict[str, Any]:
    record = {
        "ref": ref,
        "job": job.title,
        "customer": job.customer_name,
        "status": STAGES[job.stage],
        "added on": day(job.created_at.astimezone(zone).date()),
        "day of the work": day(job.work_date) if job.work_date else None,
        "price": money(job.price_cents),
        "paid so far": money(job.paid_cents) if job.paid_cents else None,
    }
    if job.owed:
        record["still owed"] = money(job.owed.cents)
        record["owed for"] = OWED[job.owed.kind]
        record["due"] = day(job.owed.due_on) if job.owed.due_on else None
        record["days late"] = job.owed.days_late or None
    if job.result:
        made = job.result.profit
        record |= {
            "finished on": day(job.result.done_on),
            "real costs": money(made.cost_cents),
            "real time": hours(made.minutes),
            "tip or extra": money(job.result.extra_cents)
            if job.result.extra_cents
            else None,
            "made": money(made.profit_cents),
            "made per hour": money(made.hourly_cents)
            if made.hourly_cents is not None
            else None,
        }
    else:
        record["guessed costs"] = money(sum(cost.cents for cost in job.costs))
        record["guessed time"] = hours(job.minutes)
    return full(record)


def product_record(ref: str, item: Product) -> dict[str, Any]:
    made = item.profit
    return full(
        {
            "ref": ref,
            "product": item.name,
            "price for each": money(item.price_cents),
            "sold so far": item.sold,
            "made so far": money(made.profit_cents) if made else None,
            "made per hour": money(made.hourly_cents)
            if made and made.hourly_cents is not None
            else None,
        }
    )


@dataclass
class Records:
    text: str
    sources: dict[str, Source]


def write_records(me: Account, profile: Profile) -> Records:
    today, zone = me.today(), ZoneInfo(profile.time_zone)
    all_jobs, all_products = list_jobs(me), list_products(me)
    jobs = [job for job in all_jobs if not job.is_sample]
    products = [item for item in all_products if not item.is_sample]
    numbers = work_out_numbers(me, jobs, products)
    # Money still owed matters however old the job is.
    shown = sorted(jobs, key=lambda job: job.owed is None)[:MOST_JOBS]
    owed = [job.owed for job in jobs if job.owed]
    late = [item for item in owed if item.days_late]
    year = [
        job.result
        for job in jobs
        if job.result and job.result.done_on.year == today.year
    ]
    spent: Counter[str] = Counter()
    for result in year:
        for cost in result.costs:
            spent[cost.label] += cost.cents
    trips = [trip for trip in list_trips(me) if trip.driven_on.year == today.year]
    tax = work_out_tax(me, jobs).years[0]
    customers = sorted(list_customers(me), key=lambda item: -item.paid_cents)

    sources: dict[str, Source] = {}
    job_records, product_records = [], []
    for number, job in enumerate(shown, 1):
        sources[f"J{number}"] = Source(kind="job", id=job.id, title=job.title)
        job_records.append(job_record(f"J{number}", job, zone))
    for number, item in enumerate(products[:MOST_OTHERS], 1):
        sources[f"P{number}"] = Source(kind="product", id=item.id, title=item.name)
        product_records.append(product_record(f"P{number}", item))

    records = {
        "today": f"{today:%A}, {day(today)}",
        "business": profile.business_name,
        "kind of work": WORK.get(profile.trade) or profile.trade_label,
        "hourly goal": money(profile.hourly_cents),
        "still owed by everyone": {
            "jobs": len(owed),
            "total": money(sum(item.cents for item in owed)),
            "late": len(late),
            "late total": money(sum(item.cents for item in late)),
        },
        "this month": totals(numbers.this_month),
        "last month": totals(numbers.last_month),
        "this year": totals(numbers.this_year),
        "month by month": {
            f"{item.starts_on:%B %Y}": totals(item)
            for item in by_month(me, jobs, 12)
            if item.jobs or item.sold
        },
        "best paid for each hour": [
            {"name": item.title, "made per hour": money(item.profit.hourly_cents or 0)}
            for item in numbers.best
        ],
        "job costs this year": {
            label: money(cents) for label, cents in spent.most_common(15)
        },
        "driving this year": {
            "miles": f"{sum(trip.tenths for trip in trips) / 10:g}",
            "worth at the IRS rate": money(sum(trip.value_cents for trip in trips)),
        }
        if trips
        else None,
        "to keep for this year's tax (a suggestion)": {
            "suggested": money(tax.suggested_cents),
            "already put aside": money(tax.saved_cents),
        }
        if tax.suggested_cents
        else None,
        "customers, most paid first": [
            {
                "name": item.name,
                "jobs": item.jobs,
                "paid": money(item.paid_cents),
                "still owed": money(item.owed_cents),
            }
            for item in customers[:MOST_OTHERS]
        ],
        "jobs": job_records,
        "products": product_records,
        "older jobs left out of this list": len(jobs) - len(shown) or None,
    }
    text = json.dumps(full(records), ensure_ascii=False)
    # Nobody can type their way out of the records.
    return Records(text.replace("<", "‹").replace(">", "›"), sources)


NUMBER = re.compile(r"\d[\d,]*(?:\.\d+)?")


def numbers_in(text: str) -> set[Decimal]:
    return {Decimal(found.replace(",", "")) for found in NUMBER.findall(text)}


def only_known_numbers(answer: str, records: Records, question: str) -> bool:
    """Whether every number in the answer was saved, or was in the question."""
    without_refs = re.sub(r'"ref": "[JP]\d+"', "", records.text)
    known = numbers_in(without_refs) | numbers_in(question)
    known |= {number.quantize(Decimal(1), "ROUND_HALF_UP") for number in known}
    return numbers_in(answer) <= known
