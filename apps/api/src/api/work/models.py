from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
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


class Profile(ProfileInput):
    sells: Literal["jobs", "products"]


# Larger than any real job, and small enough that sums stay exact everywhere.
Cents = Annotated[int, Field(ge=0, le=100_000_000)]
Minutes = Annotated[int, Field(ge=0, le=600_000)]


class Cost(Model):
    label: text(80, required=True)
    cents: Cents


class JobInput(Model):
    title: text(160, required=True)
    customer_name: text(160) = ""
    costs: list[Cost] = Field(max_length=40)
    minutes: Minutes
    hourly_cents: Cents
    price_cents: Cents
    is_sample: bool = False


class Job(JobInput):
    id: UUID
    stage: Literal["priced", "quoted", "working", "done"]
    created_at: datetime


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


class Done(Model):
    ok: bool = True
