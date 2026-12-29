"""The page someone shares: what they do, their prices and how to reach them.

`/api/work/card` is for its owner. `/api/work/public` answers visitors who are not
signed in, so every field it returns must be one the owner chose to show.
"""

import re
import secrets
import unicodedata

from fastapi import APIRouter, Depends, HTTPException
from psycopg.types.json import Jsonb

from api.rfq.auth import require_user
from api.rfq.db import connection

from .db import Me, ready
from .models import Card, CardInput, PublicCard, ShareInput
from .payments import ONE_EMAIL

router = APIRouter(prefix="/api/work/card")
# The web server signs these requests as "visitor".
public_router = APIRouter(
    prefix="/api/work/public", dependencies=[Depends(require_user)]
)

LETTERS = "abcdefghjkmnpqrstuvwxyz23456789"
NO_CARD = HTTPException(404, "Make your page first.")


def new_slug(name: str) -> str:
    """The name, and enough random letters that nobody finds a page by guessing."""
    plain = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    words = re.sub(r"[^a-z0-9]+", "-", re.sub(r"['’]", "", plain.lower()))
    start = words[:30].strip("-") or "page"
    return f"{start}-{''.join(secrets.choice(LETTERS) for _ in range(8))}"


@router.get("", response_model=Card)
def read_card(me: Me):
    row = me.one("select * from work.cards where workspace_id = %s", me.workspace)
    if row is None:
        raise NO_CARD
    return row


@router.post("", response_model=Card)
def save_card(body: CardInput, me: Me):
    if body.email and not ONE_EMAIL.fullmatch(body.email):
        raise HTTPException(422, "That email address does not look right.")
    for service in body.services:
        if service.kind != "ask" and not service.price_cents:
            raise HTTPException(422, f"Add a price for {service.title}.")
    return me.one(
        """
        insert into work.cards
            (workspace_id, slug, name, headline, area, about, phone, email, services)
        values (%s, %s, %s, %s, %s, %s, %s, %s, %s)
        on conflict (workspace_id) do update set
            name = excluded.name, headline = excluded.headline, area = excluded.area,
            about = excluded.about, phone = excluded.phone, email = excluded.email,
            services = excluded.services, updated_at = now()
        returning *
        """,
        me.workspace,
        new_slug(body.name),
        body.name,
        body.headline,
        body.area,
        body.about,
        body.phone,
        body.email,
        Jsonb([service.model_dump() for service in body.services]),
    )


@router.post("/share", response_model=Card)
def share_card(body: ShareInput, me: Me):
    """Turn the page on or off. Its link stays the same."""
    row = me.one(
        """
        update work.cards set shared = %s, updated_at = now()
        where workspace_id = %s returning *
        """,
        body.shared,
        me.workspace,
    )
    if row is None:
        raise NO_CARD
    return row


@public_router.get("/cards/{slug}", response_model=PublicCard)
def public_card(slug: str):
    ready()
    with connection() as conn:
        row = conn.execute(
            """
            select p.trade, c.name, c.headline, c.area, c.about, c.phone, c.email,
                c.services, coalesce(
                (select jsonb_agg(jsonb_build_object('stars', r.stars, 'words', r.words,
                        'name', r.name, 'written_on', r.written_at::date)
                        order by r.written_at desc)
                 from work.reviews r join work.jobs j on j.id = r.job_id
                 where j.workspace_id = c.workspace_id and r.shown), '[]'::jsonb)
                 as reviews
            from work.cards c join work.profiles p using (workspace_id)
            where c.slug = %s and c.shared
            """,
            (slug,),
        ).fetchone()
    if row is None:
        raise HTTPException(404, "This page is not shared.")
    return row
