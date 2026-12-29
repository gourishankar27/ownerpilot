from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID
from zoneinfo import available_timezones

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator
from pydantic.alias_generators import to_camel

Trade = Literal["chef", "bar", "mech", "dev", "sell", "clean", "photo", "other"]


def text(limit: int, required: bool = False):
    return Annotated[
        str,
        StringConstraints(
            strip_whitespace=True, min_length=1 if required else 0, max_length=limit
        ),
    ]


class Model(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class ProfileInput(Model):
    trade: Trade
    trade_label: text(60) = ""
    hourly_cents: int = Field(ge=100, le=100_000)
    business_name: text(160, required=True)
    email: text(200) = ""
    phone: text(40) = ""
    # The person's own time zone decides what "today" and "overdue" mean.
    time_zone: text(64) = "America/New_York"

    @field_validator("time_zone")
    @classmethod
    def known_time_zone(cls, value: str) -> str:
        return value if value in available_timezones() else "America/New_York"


class Profile(ProfileInput):
    sells: Literal["jobs", "products"]
    # The share of what they make that they want to keep for tax.
    tax_percent: int
    # Whether this server can send reminder emails.
    can_email: bool
    # Whether there are plans to choose, and what this person's plan does not have.
    has_plans: bool
    locked: list[str]


# Larger than any real job, and small enough that sums stay exact everywhere.
Cents = Annotated[int, Field(ge=0, le=100_000_000)]
Minutes = Annotated[int, Field(ge=0, le=600_000)]


class Cost(Model):
    label: text(80, required=True)
    cents: Cents


Lines = Annotated[list[text(200, required=True)], Field(max_length=30)]


class JobInput(Model):
    title: text(160, required=True)
    customer_name: text(160) = ""
    costs: list[Cost] = Field(max_length=40)
    minutes: Minutes
    hourly_cents: Cents
    price_cents: Cents
    is_sample: bool = False
    # What the quote will promise, when a job is repeated. Only used for a new job.
    includes: Lines = []
    # The day of the work, if it was said. Only used for a new job.
    work_date: date | None = None
    checklist: Lines = Field(default=[], exclude=True)


class Task(Model):
    id: UUID
    label: str
    done: bool


class TaskInput(Model):
    # The line it was before, or nothing for a new one.
    id: UUID | None = None
    label: text(200, required=True)


class ChecklistInput(Model):
    tasks: list[TaskInput] = Field(max_length=30)


class TaskDone(Model):
    done: bool


PhotoKind = Literal["receipt", "before", "after"]


class PhotoInput(Model):
    label: text(80) = ""
    cents: Cents = 0


class Photo(PhotoInput):
    id: UUID
    kind: PhotoKind
    width: int
    height: int


class Profit(Model):
    """Money in, minus fees and costs. The person's own pay comes out of this."""

    income_cents: int
    fee_cents: int
    cost_cents: int
    minutes: int
    profit_cents: int
    hourly_cents: int | None


Stage = Literal["priced", "quoted", "working", "done", "lost"]


class QuoteInput(Model):
    customer_name: text(160) = ""
    customer_email: text(200) = ""
    customer_phone: text(40) = ""
    work_date: date | None = None
    includes: Lines
    deposit_cents: Cents = 0
    valid_until: date


class Quote(Model):
    number: str
    deposit_cents: Cents
    valid_until: date
    sent_at: datetime | None


class InvoiceInput(Model):
    due_on: date | None = None


class Invoice(Model):
    number: str
    issued_on: date
    due_on: date
    total_cents: Cents
    sent_at: datetime | None
    auto_remind: bool
    last_reminder_at: datetime | None


class PaymentInput(Model):
    cents: Annotated[int, Field(gt=0, le=100_000_000)]
    paid_on: date | None = None


class Payment(Model):
    id: UUID
    cents: Cents
    paid_on: date


class Owed(Model):
    """What the customer should pay next, and how late it is."""

    # "job" is a finished job without an invoice.
    kind: Literal["deposit", "invoice", "job"]
    cents: Cents
    due_on: date | None
    days_late: int


class FinishInput(Model):
    costs: list[Cost] = Field(max_length=40)
    minutes: Minutes
    # A tip, or anything they paid on top of the price.
    extra_cents: Cents = 0
    done_on: date | None = None


class PastJobInput(Model):
    """A job from before the app, with only what someone still remembers."""

    title: text(160, required=True)
    customer_name: text(160) = ""
    done_on: date
    price_cents: Cents
    cost_cents: Cents = 0
    minutes: Minutes
    paid: bool = True


class Result(Model):
    costs: list[Cost]
    minutes: Minutes
    extra_cents: Cents
    done_on: date
    profit: Profit


class RemindInput(Model):
    auto_remind: bool
    customer_email: text(200) = ""


class TemplateInput(Model):
    title: text(160, required=True)
    costs: list[Cost] = Field(max_length=40)
    minutes: Minutes
    price_cents: Cents
    includes: Lines = []
    checklist: Lines = []


class Template(TemplateInput):
    id: UUID


class CustomerInput(Model):
    name: text(160, required=True)
    email: text(200) = ""
    phone: text(40) = ""
    notes: text(4000) = ""


class Customer(CustomerInput):
    id: UUID
    # Counted from their jobs.
    jobs: int
    paid_cents: int
    owed_cents: int


class Nudge(Model):
    """A past customer to write to, and why now."""

    customer_id: UUID
    name: str
    phone: str
    email: str
    # "year": around this time last year. "quiet": it has been a while.
    kind: Literal["year", "quiet"]
    # The job the reason is about.
    job_id: UUID
    job_title: str
    done_on: date
    # Since their last job, and how often they usually book if that is known.
    days_since: int
    usual_days: int | None


class TripInput(Model):
    job_id: UUID | None = None
    driven_on: date
    # Tenths of a mile, there and back.
    tenths: Annotated[int, Field(gt=0, le=100_000)]
    label: text(200) = ""


class Trip(TripInput):
    id: UUID
    job_title: str | None
    # The IRS rate that day in tenths of a cent, and what the drive is worth at it.
    rate: int
    value_cents: int


class Job(JobInput):
    id: UUID
    customer_id: UUID | None
    tasks: list[Task]
    photos: list[Photo]
    stage: Stage
    created_at: datetime
    customer_email: str
    customer_phone: str
    quote: Quote | None
    invoice: Invoice | None
    payments: list[Payment]
    paid_cents: Cents
    owed: Owed | None
    result: Result | None


class StageInput(Model):
    stage: Literal["quoted", "working", "lost"]


class ProductInput(Model):
    name: text(160, required=True)
    costs: list[Cost] = Field(max_length=40)
    minutes: Minutes
    hourly_cents: Cents
    marketplace: Literal["etsy", "amazon", "ebay", "site", "person", "other"]
    fee_bps: int = Field(ge=0, le=9000)
    fee_fixed_cents: Annotated[int, Field(ge=0, le=100_000)]
    price_cents: Cents
    is_sample: bool = False


class Product(ProductInput):
    id: UUID
    created_at: datetime
    # Everything sold so far, or nothing when there are no sales yet.
    sold: int
    profit: Profit | None


class SaleInput(Model):
    quantity: Annotated[int, Field(gt=0, le=100_000)]
    income_cents: Cents
    fee_cents: Cents = 0
    costs: list[Cost] = Field(max_length=40)
    minutes: Minutes
    sold_on: date | None = None


class Sale(Model):
    id: UUID
    sold_on: date
    quantity: int
    costs: list[Cost]
    profit: Profit


class Totals(Model):
    """Everything finished or sold in a stretch of days, together."""

    starts_on: date
    jobs: int
    sold: int
    profit: Profit


class Earner(Model):
    kind: Literal["job", "product"]
    id: UUID
    title: str
    profit: Profit


class Numbers(Model):
    this_month: Totals
    last_month: Totals
    this_year: Totals
    # What paid the most for each hour, up to three.
    best: list[Earner]


Span = Literal["week", "month", "year"]


class Spent(Model):
    """Costs with the same name together. Can be more than one cost may be."""

    label: str
    cents: int


class Summary(Model):
    """How a week, a month or a year went."""

    span: Span
    starts_on: date
    # The last day in it.
    ends_on: date
    # Whether today is in it.
    is_now: bool
    totals: Totals
    # The one before, to compare with.
    before: Totals
    # Money that came in on these days: payments, tips and sales.
    received_cents: int
    # The real costs added up by name, the biggest first.
    costs: list[Spent]
    # What was finished or sold, the best paid for each hour first.
    earners: list[Earner]
    tenths: int
    miles_cents: int
    # Each month of a year so far, the oldest first. Empty for a week or a month.
    months: list[Totals]
    # The first day with anything to show, if there is one.
    first_on: date | None


class Pace(Model):
    """This month so far, next to what is usual by this day."""

    starts_on: date
    made_cents: int
    # Work customers said yes to for the rest of the month.
    booked_jobs: int
    booked_cents: int
    usual_cents: int
    slow: bool


class MonthAhead(Model):
    starts_on: date
    # The same month the last time it was over.
    last_year: Totals
    level: Literal["busy", "usual", "slow"]
    # The biggest costs of that month.
    spent: list[Spent]
    booked_jobs: int
    booked_cents: int


class Outlook(Model):
    # Months before this one since the first work, and how many each part needs.
    months_known: int
    for_alerts: int
    for_planner: int
    this_month: Pace
    next_is_slow: bool
    # The next twelve months. Empty until there is a year to go by.
    ahead: list[MonthAhead]


class YearCard(Model):
    """A year in counts. Nobody and nothing is named."""

    year: int
    # Whether most of the year is there.
    ready: bool
    jobs: int
    sold: int
    minutes: int
    customers: int
    busiest_month: date | None
    # Only reviews the owner shows on their page.
    reviews: int
    star_tenths: int
    # Shown on the picture only when the person asks for it.
    made_cents: int


class TaxPercent(Model):
    percent: Annotated[int, Field(ge=5, le=60)]


class TaxSavingInput(Model):
    year: int
    cents: Annotated[int, Field(gt=0, le=100_000_000)]


class TaxSaving(Model):
    id: UUID
    cents: int
    saved_on: date


class TaxYear(Model):
    """What to keep for one year's tax."""

    year: int
    profit_cents: int
    suggested_cents: int
    # The part of it that can wait until customers pay.
    waiting_cents: int
    saved_cents: int
    to_save_cents: int
    savings: list[TaxSaving]


class Tax(Model):
    percent: int
    # This year, then last year if anything was made in it.
    years: list[TaxYear]


class Service(Model):
    title: text(80, required=True)
    # A set price, a starting price, a price for each hour, or "ask me".
    kind: Literal["fixed", "from", "hour", "ask"]
    price_cents: Cents = 0


class CardInput(Model):
    """What people see on the page someone shares. All of it was typed for that page."""

    name: text(160, required=True)
    headline: text(120) = ""
    area: text(120) = ""
    about: text(600) = ""
    phone: text(40) = ""
    email: text(200) = ""
    services: list[Service] = Field(max_length=30)


class Card(CardInput):
    slug: str
    shared: bool


class ShareInput(Model):
    shared: bool


class ReviewInput(Model):
    """What a customer writes."""

    stars: Annotated[int, Field(ge=1, le=5)]
    words: text(1000) = ""
    # How they want to be shown.
    name: text(80, required=True)


class ShowInput(Model):
    shown: bool
    # The version the owner read, so newer words are never published unseen.
    written_at: datetime


class Review(Model):
    """A review as its owner sees it."""

    job_id: UUID
    job_title: str
    customer_name: str
    # The last part of the customer's private link.
    token: str
    # Nothing until the customer wrote it.
    stars: int | None
    words: str
    name: str
    written_at: datetime | None
    # Nothing until the owner decided.
    shown: bool | None


class PublicReview(Model):
    """What the customer sees when they open their link."""

    trade: Trade
    business_name: str
    job_title: str
    stars: int | None
    words: str
    name: str
    # The owner can look, but not write.
    is_owner: bool


class ShownReview(Model):
    stars: int
    words: str
    name: str
    written_on: date


class PublicCard(CardInput):
    # For the colors and the drawing.
    trade: Trade
    # Only the ones the owner chose to show.
    reviews: list[ShownReview]


class Helper(Model):
    """Whether the AI helper is on, and how many questions are left this month."""

    on: bool
    limit: int
    left: int
    renews_on: date


class PlanPrice(Model):
    every: Literal["month", "year"]
    cents: int


class PlanChoice(Model):
    every: Literal["month", "year"]


class Plan(Model):
    """What someone pays for OwnerPilot, and what the free plan has."""

    paid: bool
    every: Literal["month", "year"] | None
    # When it renews, or when it stops if it was canceled.
    until: datetime | None
    ends: bool
    card_failed: bool
    # The free plan. Zero means there is no limit, or no helper.
    jobs_a_month: int
    jobs_added: int
    questions_a_month: int
    paid_questions_a_month: int
    paid_parts: list[str]
    prices: list[PlanPrice]


class Address(Model):
    """A page of another company to go to."""

    url: str


class Question(Model):
    question: text(300, required=True)


class Source(Model):
    kind: Literal["job", "product"]
    id: UUID
    title: str


class Answer(Model):
    # False when the saved numbers do not hold the answer.
    known: bool
    answer: str
    # What the answer is about, so the person can check it.
    sources: list[Source]
    helper: Helper


class SpokenInput(Model):
    text: text(1500, required=True)


class SpokenJob(Model):
    """What was heard, for the person to check. Zero means it was not said."""

    title: text(160, required=True)
    customer_name: text(160)
    costs: list[Cost] = Field(max_length=40)
    minutes: Minutes
    price_cents: Cents
    work_date: date | None
    includes: Lines


class AnswerReport(Model):
    reason: Literal["wrong", "harmful", "other"]
    question: text(300, required=True)
    answer: text(1000, required=True)
    note: text(500) = ""


class Done(Model):
    ok: bool = True
