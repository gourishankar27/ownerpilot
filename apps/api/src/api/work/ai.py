"""The only place that talks to the AI model, and the limits on using it."""

from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import date, timedelta
from functools import lru_cache
import logging
from typing import Literal
from uuid import UUID

import anthropic
from fastapi import HTTPException
from pydantic import BaseModel, ValidationError

from api.config import get_settings

from .db import Account
from .models import Helper
from .plans import is_paid

log = logging.getLogger(__name__)

# Extra tries a day for answers that did not count, so failures cannot run up a bill.
SPARE_TRIES = 5


class NoAnswer(Exception):
    """The model gave nothing that can be used. The question is given back."""

    def __init__(self, message: str = "") -> None:
        self.message = message or (
            "The helper could not answer just now. This question was not counted. "
            "Please try again."
        )


@dataclass
class Use:
    """One counted use, and what it took."""

    id: UUID
    input_tokens: int = 0
    output_tokens: int = 0

    def ask[T: BaseModel](self, system: str, message: str, shape: type[T]) -> T:
        settings = get_settings()
        try:
            reply = client(settings.anthropic_api_key).messages.parse(
                model=settings.ai_model,
                # Room for thinking plus a short answer.
                max_tokens=4000,
                output_config={"effort": "low"},
                system=system,
                messages=[{"role": "user", "content": message}],
                output_format=shape,
            )
        except anthropic.APIStatusError as error:
            # Never the message itself: it can repeat what the person sent.
            log.error("AI answered %s (%s)", error.status_code, error.request_id)
            raise NoAnswer from None
        except anthropic.APIConnectionError as error:
            log.error("AI not reached: %s", type(error).__name__)
            raise NoAnswer from None
        except ValidationError:
            log.error("AI answer was cut off or did not fit")
            raise NoAnswer from None
        self.input_tokens = reply.usage.input_tokens
        self.output_tokens = reply.usage.output_tokens
        if reply.stop_reason != "end_turn" or reply.parsed_output is None:
            log.error("AI stopped early: %s", reply.stop_reason)
            raise NoAnswer
        return reply.parsed_output


@lru_cache(maxsize=1)
def client(key: str) -> anthropic.Anthropic:
    # Two tries fit in the 30 seconds the web server waits.
    return anthropic.Anthropic(api_key=key, timeout=12, max_retries=1)


def next_month(first: date) -> date:
    return (first + timedelta(days=31)).replace(day=1)


def helper_status(me: Account) -> Helper:
    settings = get_settings()
    month = me.today().replace(day=1)
    row = me.one(
        "select count(*) as used from work.ai_uses where workspace_id = %s and month = %s and counted",
        me.workspace,
        month,
    )
    paid = settings.can_sell and is_paid(me)
    limit = (
        settings.ai_questions_a_month_paid if paid else settings.ai_questions_a_month
    )
    return Helper(
        on=settings.can_ask,
        limit=limit,
        left=max(0, limit - row["used"]),
        renews_on=next_month(month),
    )


def check_limits(me: Account) -> None:
    settings = get_settings()
    status = helper_status(me)
    if not status.on:
        raise HTTPException(409, "The helper is not turned on here yet.")
    if not status.left:
        day = f"{status.renews_on:%B} 1"
        raise HTTPException(
            409, f"You have used all your questions this month. New ones come on {day}."
        )
    tries = me.one(
        """
        select count(*) filter (where workspace_id = %s
                and created_at > now() - interval '1 day') as mine,
            count(*) filter (where created_at >= date_trunc('month', now())) as everyone
        from work.ai_uses
        where created_at > now() - interval '32 days'
        """,
        me.workspace,
    )
    if tries["mine"] >= status.limit + SPARE_TRIES:
        raise HTTPException(409, "The helper needs a rest. Please try again tomorrow.")
    if tries["everyone"] >= settings.ai_questions_for_everyone:
        log.error("The monthly AI limit for everyone is used up")
        raise HTTPException(
            409, "The helper is resting this month. Everything else still works."
        )


@contextmanager
def one_use(me: Account, kind: Literal["ask", "speak"]) -> Iterator[Use]:
    """Counts a question before it is asked, and gives it back if no answer came."""
    # One at a time, so questions sent together cannot pass the limit.
    me.conn.execute("select pg_advisory_xact_lock(184255711)")
    check_limits(me)
    row = me.one(
        "insert into work.ai_uses(workspace_id, kind, month) values (%s, %s, %s) returning id",
        me.workspace,
        kind,
        me.today().replace(day=1),
    )
    # Saved now: nothing in the database waits while the model thinks.
    me.conn.commit()
    use = Use(row["id"])
    counted = False
    try:
        yield use
        counted = True
    except NoAnswer as error:
        raise HTTPException(409, error.message) from None
    finally:
        me.conn.execute(
            "update work.ai_uses set counted = %s, input_tokens = %s, output_tokens = %s where id = %s",
            (counted, use.input_tokens, use.output_tokens, use.id),
        )
        me.conn.commit()
