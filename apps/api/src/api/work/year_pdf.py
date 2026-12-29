"""A year on paper, for the person and their tax pro."""

from datetime import date

from .models import Summary
from .pdf import INK, MARGIN, QUIET, WIDTH, Page, Paper, long_date, money

RIGHT = WIDTH - MARGIN


class YearPage(Page):
    def heading_line(self, text: str) -> None:
        # Never alone at the bottom of a page.
        self.room(70)
        self.y -= 10
        self.write(text, MARGIN, RIGHT - MARGIN, 16, self.heading, gap=1.5)
        self.y -= 2

    def row(self, cells: list[str], stops: list[float], bold: bool = False) -> None:
        """The first cell on the left, the others ending at their stops."""
        self.room(20)
        font = self.bold if bold else self.regular
        self.canvas.setFont(font, 11)
        self.canvas.setFillColor(INK)
        self.canvas.drawString(MARGIN, self.y - 12, cells[0])
        for text, stop in zip(cells[1:], stops):
            self.canvas.drawRightString(stop, self.y - 12, text)
        self.canvas.setStrokeColor(self.tint)
        self.canvas.line(MARGIN, self.y - 18, RIGHT, self.y - 18)
        self.y -= 20

    def small(self, text: str) -> None:
        self.y -= 4
        self.write(text, MARGIN, RIGHT - MARGIN, 10, color=QUIET)


def render_year(summary: Summary, who: dict, today: date) -> bytes:
    year = summary.starts_on.year
    made = summary.totals.profit
    page = YearPage(
        Paper(
            kind="Year summary",
            number=str(year),
            trade=who["trade"],
            business=who["name"],
            contact=[x for x in (who["phone"], who["email"]) if x],
            customer=[],
            title="",
            includes=[],
            facts=[],
            lines=[],
            total=("", ""),
            after_total=[],
        )
    )
    page.header()
    page.write(
        f"January 1 to {long_date(today if summary.is_now else summary.ends_on)}"
        + (", so far" if summary.is_now else ""),
        MARGIN,
        RIGHT - MARGIN,
        12,
        page.bold,
    )

    page.heading_line("Money that came in")
    page.row(["Payments, tips and sales", money(summary.received_cents)], [RIGHT], True)
    page.small("Counted on the day it was paid, whenever the work was done.")

    page.heading_line("Finished work and sales")
    if summary.totals.jobs:
        page.row(["Jobs finished", str(summary.totals.jobs)], [RIGHT])
    if summary.totals.sold:
        page.row(["Products sold", f"{summary.totals.sold:,}"], [RIGHT])
    page.row(["Charged", money(made.income_cents)], [RIGHT])
    if made.fee_cents:
        page.row(["Marketplace fees", money(-made.fee_cents)], [RIGHT])
    page.row(["Costs", money(-made.cost_cents)], [RIGHT])
    page.row(["Made, before taxes", money(made.profit_cents)], [RIGHT], True)
    page.small("Counted on the day the job was finished or the product was sold.")

    if summary.costs:
        page.heading_line("What was spent on finished work and sales")
        for cost in summary.costs:
            page.row([cost.label, money(cost.cents)], [RIGHT])
        page.row(["All costs", money(made.cost_cents)], [RIGHT], True)

    if summary.tenths:
        page.heading_line("Driving for work")
        miles = f"{summary.tenths / 10:,.1f}".removesuffix(".0")
        page.row(["Miles", miles], [RIGHT])
        page.row(
            ["Worth at the IRS standard rate", money(summary.miles_cents)],
            [RIGHT],
            True,
        )
        page.small(
            "Not taken off the numbers above. If driving is also listed as a cost, "
            "count only one of the two."
        )

    # The whole table stays on one page.
    page.room(20 * len(summary.months) + 70)
    page.heading_line("Month by month")
    stops = [310, 430, RIGHT]
    page.row(["", "Charged", "Costs and fees", "Made"], stops, True)
    for month in summary.months:
        profit = month.profit
        page.row(
            [
                f"{month.starts_on:%B}",
                money(profit.income_cents),
                money(profit.cost_cents + profit.fee_cents),
                money(profit.profit_cents),
            ],
            stops,
        )

    page.y -= 10
    page.small(
        f"Added up by OwnerPilot from what {who['name']} typed in. It is not a tax form "
        "or tax advice. Costs that were not added to a job or a sale are not here."
    )
    page.footer()
    page.canvas.save()
    return page.buffer.getvalue()
