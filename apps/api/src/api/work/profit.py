"""What was really made. Whole cents, before taxes."""

from .models import Profit


def work_out(income: int, costs: int, minutes: int, fees: int = 0) -> Profit:
    made = income - fees - costs
    return Profit(
        income_cents=income,
        fee_cents=fees,
        cost_cents=costs,
        minutes=minutes,
        profit_cents=made,
        hourly_cents=per_hour(made, minutes),
    )


def per_hour(cents: int, minutes: int) -> int | None:
    """Rounded to the nearest cent, halves away from zero. None without any time."""
    if minutes <= 0:
        return None
    size = (abs(cents) * 60 * 2 + minutes) // (2 * minutes)
    return -size if cents < 0 else size
