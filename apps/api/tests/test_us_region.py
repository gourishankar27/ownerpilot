"""US-facing defaults: dollars, US spreadsheet dates and the demo business."""

import pytest

from api.config import Settings
from api.services.demo_data import (
    format_usd_short,
    normalize_date_text,
    preview_upload,
    to_float,
    to_int,
)


@pytest.mark.parametrize(
    "amount,expected",
    [(950, "$950"), (5570, "$5.6K"), (127000, "$127.0K"), (1250000, "$1.25M")],
)
def test_money_is_shown_in_dollars(amount, expected):
    assert format_usd_short(amount) == expected


@pytest.mark.parametrize(
    "value,expected",
    [
        ("5/1/2026", "2026-05-01"),
        ("12/31/26", "2026-12-31"),
        ("2026-05-01", "2026-05-01"),
        ("not a date", "not a date"),
    ],
)
def test_us_dates_are_stored_as_iso(value, expected):
    assert normalize_date_text(value) == expected


def test_us_spreadsheet_import():
    csv = b'date,sku,qty,revenue_usd\n5/1/2026,COF-12,"1,200","$1,234.50"\n'
    preview, rows = preview_upload("sales", "sales.csv", csv)
    assert preview.warnings == []
    assert rows[0]["date"] == "2026-05-01"
    assert to_float(rows[0]["amount_inr"]) == 1234.5
    assert to_int(rows[0]["quantity"]) == 1200


def test_rupee_column_names_still_import():
    preview, rows = preview_upload(
        "expenses",
        "old.csv",
        b"date,label,category,amount_inr\n2026-05-01,Rent,Facility,10\n",
    )
    assert preview.warnings == []
    assert rows[0]["amount_inr"] == 10


def test_demo_business_is_not_a_pharmacy():
    fields = Settings.model_fields
    assert fields["demo_workspace_slug"].default == "maple-street-bakery"
