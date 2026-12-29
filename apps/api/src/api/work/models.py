from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, StringConstraints
from pydantic.alias_generators import to_camel
from pydantic import Field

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
