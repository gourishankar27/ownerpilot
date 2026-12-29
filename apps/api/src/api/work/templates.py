"""Ready-made jobs: work someone does often, ready to start a new job from."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from psycopg.types.json import Jsonb

from .db import Account, account
from .models import Done, Template, TemplateInput

router = APIRouter(prefix="/api/work/templates")

LIMIT = 200


def load_template(me: Account, template_id: UUID) -> Template:
    row = me.one(
        "select * from work.templates where workspace_id = %s and id = %s",
        me.workspace,
        template_id,
    )
    if row is None:
        raise HTTPException(404, "That ready-made job was not found.")
    return Template(**row)


def values(body: TemplateInput) -> tuple:
    return (
        body.title,
        Jsonb([cost.model_dump() for cost in body.costs]),
        body.minutes,
        body.price_cents,
        body.includes,
        body.checklist,
    )


@router.get("", response_model=list[Template])
def list_templates(me: Account = Depends(account)):
    return me.all(
        "select * from work.templates where workspace_id = %s order by lower(title), created_at",
        me.workspace,
    )


@router.post("", response_model=Template)
def create_template(body: TemplateInput, me: Account = Depends(account)):
    count = me.one(
        "select count(*) as n from work.templates where workspace_id = %s", me.workspace
    )
    if count["n"] >= LIMIT:
        raise HTTPException(409, "That is a lot of ready-made jobs. Delete one first.")
    return me.one(
        """
        insert into work.templates
            (workspace_id, title, costs, minutes, price_cents, includes, checklist)
        values (%s, %s, %s, %s, %s, %s, %s) returning *
        """,
        me.workspace,
        *values(body),
    )


@router.get("/{template_id}", response_model=Template)
def read_template(template_id: UUID, me: Account = Depends(account)):
    return load_template(me, template_id)


@router.post("/{template_id}", response_model=Template)
def update_template(
    template_id: UUID, body: TemplateInput, me: Account = Depends(account)
):
    load_template(me, template_id)
    return me.one(
        """
        update work.templates set title = %s, costs = %s, minutes = %s,
            price_cents = %s, includes = %s, checklist = %s, updated_at = now()
        where id = %s returning *
        """,
        *values(body),
        template_id,
    )


@router.delete("/{template_id}", response_model=Done)
def delete_template(template_id: UUID, me: Account = Depends(account)):
    load_template(me, template_id)
    me.conn.execute("delete from work.templates where id = %s", (template_id,))
    return Done()
