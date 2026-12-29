"""Products: what one costs to make and sell, and its price."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from .db import Account, account
from .models import Done, Product, ProductInput
from .profit import work_out

router = APIRouter(prefix="/api/work/products")

PRODUCTS = """
    select p.*, coalesce(
        (select jsonb_agg(jsonb_build_object('label', c.label, 'cents', c.cents)
                          order by c.position)
         from work.product_costs c where c.product_id = p.id), '[]'::jsonb) as costs,
        s.sold, s.income, s.fees, s.minutes as sold_minutes, s.spent
    from work.products p
    left join lateral (
        select coalesce(sum(quantity), 0)::bigint as sold,
            sum(income_cents)::bigint as income, sum(fee_cents)::bigint as fees,
            sum(minutes)::bigint as minutes,
            (select coalesce(sum(c.cents), 0)::bigint from work.sale_costs c
             join work.sales x on x.id = c.sale_id where x.product_id = p.id) as spent
        from work.sales where product_id = p.id) s on true
    where p.workspace_id = %s
"""


def to_product(row: dict) -> Product:
    profit = (
        work_out(row["income"], row["spent"], row["sold_minutes"], row["fees"])
        if row["sold"]
        else None
    )
    return Product(**row, profit=profit)


def load_product(me: Account, product_id: UUID) -> Product:
    row = me.one(PRODUCTS + " and p.id = %s", me.workspace, product_id)
    if row is None:
        raise HTTPException(404, "That product was not found.")
    return to_product(row)


def save_costs(me: Account, product_id: UUID, body: ProductInput) -> None:
    me.conn.execute(
        "delete from work.product_costs where product_id = %s", (product_id,)
    )
    for position, cost in enumerate(body.costs):
        me.conn.execute(
            "insert into work.product_costs(product_id, position, label, cents) values (%s, %s, %s, %s)",
            (product_id, position, cost.label, cost.cents),
        )


@router.get("", response_model=list[Product])
def list_products(me: Account = Depends(account)):
    return [
        to_product(row)
        for row in me.all(PRODUCTS + " order by p.created_at desc", me.workspace)
    ]


@router.post("", response_model=Product)
def create_product(body: ProductInput, me: Account = Depends(account)):
    row = me.one(
        """
        insert into work.products
            (workspace_id, name, minutes, hourly_cents, marketplace, fee_bps,
             fee_fixed_cents, price_cents, is_sample)
        values (%s, %s, %s, %s, %s, %s, %s, %s, %s) returning id
        """,
        me.workspace,
        body.name,
        body.minutes,
        body.hourly_cents,
        body.marketplace,
        body.fee_bps,
        body.fee_fixed_cents,
        body.price_cents,
        body.is_sample,
    )
    save_costs(me, row["id"], body)
    return load_product(me, row["id"])


@router.get("/{product_id}", response_model=Product)
def read_product(product_id: UUID, me: Account = Depends(account)):
    return load_product(me, product_id)


@router.post("/{product_id}", response_model=Product)
def update_product(
    product_id: UUID, body: ProductInput, me: Account = Depends(account)
):
    load_product(me, product_id)
    me.conn.execute(
        """
        update work.products set name = %s, minutes = %s, hourly_cents = %s,
            marketplace = %s, fee_bps = %s, fee_fixed_cents = %s, price_cents = %s,
            updated_at = now()
        where id = %s
        """,
        (
            body.name,
            body.minutes,
            body.hourly_cents,
            body.marketplace,
            body.fee_bps,
            body.fee_fixed_cents,
            body.price_cents,
            product_id,
        ),
    )
    save_costs(me, product_id, body)
    return load_product(me, product_id)


@router.delete("/{product_id}", response_model=Done)
def delete_product(product_id: UUID, me: Account = Depends(account)):
    load_product(me, product_id)
    me.conn.execute("delete from work.products where id = %s", (product_id,))
    return Done()
