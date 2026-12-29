"""Sales of a product, with the real fees, shipping and ads of each batch."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from .db import Account, account
from .models import Done, Sale, SaleInput
from .products import load_product
from .profit import work_out

router = APIRouter(prefix="/api/work/products/{product_id}/sales")

SALES = """
    select s.*, coalesce(
        (select jsonb_agg(jsonb_build_object('label', c.label, 'cents', c.cents)
                          order by c.position)
         from work.sale_costs c where c.sale_id = s.id), '[]'::jsonb) as costs
    from work.sales s where s.product_id = %s
"""


def to_sale(row: dict) -> Sale:
    costs = sum(cost["cents"] for cost in row["costs"])
    return Sale(
        **row,
        profit=work_out(row["income_cents"], costs, row["minutes"], row["fee_cents"]),
    )


@router.get("", response_model=list[Sale])
def list_sales(product_id: UUID, me: Account = Depends(account)):
    load_product(me, product_id)
    rows = me.all(SALES + " order by s.sold_on desc, s.created_at desc", product_id)
    return [to_sale(row) for row in rows]


@router.post("", response_model=Sale)
def add_sale(product_id: UUID, body: SaleInput, me: Account = Depends(account)):
    load_product(me, product_id)
    today = me.today()
    if body.sold_on and body.sold_on > today:
        raise HTTPException(422, "Pick the day of the sale, not a day to come.")
    sale = me.one(
        """
        insert into work.sales
            (product_id, sold_on, quantity, income_cents, fee_cents, minutes)
        values (%s, %s, %s, %s, %s, %s) returning id
        """,
        product_id,
        body.sold_on or today,
        body.quantity,
        body.income_cents,
        body.fee_cents,
        body.minutes,
    )
    for position, cost in enumerate(body.costs):
        me.conn.execute(
            "insert into work.sale_costs(sale_id, position, label, cents) values (%s, %s, %s, %s)",
            (sale["id"], position, cost.label, cost.cents),
        )
    return to_sale(me.one(SALES + " and s.id = %s", product_id, sale["id"]))


@router.delete("/{sale_id}", response_model=Done)
def remove_sale(product_id: UUID, sale_id: UUID, me: Account = Depends(account)):
    load_product(me, product_id)
    me.conn.execute(
        "delete from work.sales where product_id = %s and id = %s",
        (product_id, sale_id),
    )
    return Done()
