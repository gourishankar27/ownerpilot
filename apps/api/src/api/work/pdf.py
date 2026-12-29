"""The quote and invoice a customer receives, as a one-color branded PDF."""

from dataclasses import dataclass
from datetime import date
from functools import lru_cache
from io import BytesIO
from pathlib import Path

from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

# The same main, dark and tint colors as the app, in apps/web/lib/owner/trades.ts.
COLORS = {
    "chef": ("#c4301c", "#8c1b0c", "#ffeae0"),
    "bar": ("#7a2e8e", "#521663", "#f6e8fa"),
    "mech": ("#1b4f8f", "#0e3160", "#e3eefa"),
    "dev": ("#3b3a9e", "#24236b", "#eaeafb"),
    "sell": ("#0b6b5d", "#06463d", "#def4ec"),
    "clean": ("#0b6aa3", "#06446b", "#dff1fb"),
    "photo": ("#b01f62", "#770f3f", "#fde6ef"),
    "other": ("#3f6212", "#28400a", "#eef5dc"),
}
INK = HexColor("#17181c")
QUIET = HexColor("#55585f")
WIDTH, HEIGHT = letter
MARGIN = 54
BOTTOM = 72


@dataclass
class Paper:
    kind: str
    number: str
    trade: str
    business: str
    contact: list[str]
    customer: list[str]
    title: str
    includes: list[str]
    facts: list[tuple[str, str]]
    lines: list[tuple[str, str]]
    total: tuple[str, str]
    after_total: list[tuple[str, str]]
    note: str = ""
    sample: bool = False


def money(cents: int) -> str:
    sign = "-" if cents < 0 else ""
    return f"{sign}${abs(cents) // 100:,}.{abs(cents) % 100:02d}"


def long_date(day: date) -> str:
    return f"{day:%B} {day.day}, {day.year}"


@lru_cache(maxsize=1)
def fonts() -> tuple[str, str, str]:
    folder = Path(__file__).parent / "fonts"
    names = ("Figtree-Regular", "Figtree-Bold", "Gabarito-ExtraBold")
    for name in names:
        pdfmetrics.registerFont(TTFont(name, folder / f"{name}.ttf"))
    return names


class Page:
    def __init__(self, paper: Paper):
        self.paper = paper
        self.regular, self.bold, self.heading = fonts()
        self.buffer = BytesIO()
        self.canvas = Canvas(self.buffer, pagesize=letter)
        self.canvas.setTitle(f"{paper.kind} {paper.number}")
        self.canvas.setAuthor(paper.business)
        self.main, self.dark, self.tint = map(HexColor, COLORS[paper.trade])
        self.y = HEIGHT - MARGIN

    def room(self, height: float) -> None:
        """Start a new page when the next block does not fit on this one."""
        if self.y - height < BOTTOM:
            self.footer()
            self.canvas.showPage()
            self.y = HEIGHT - MARGIN

    def write(
        self,
        text: str,
        x: float,
        width: float,
        size: float = 11,
        font: str | None = None,
        color=INK,
        gap: float = 1.4,
    ) -> None:
        font = font or self.regular
        for line in simpleSplit(text, font, size, width):
            self.room(size * gap)
            self.canvas.setFont(font, size)
            self.canvas.setFillColor(color)
            self.canvas.drawString(x, self.y - size, line)
            self.y -= size * gap

    def footer(self) -> None:
        self.canvas.setFont(self.regular, 9)
        self.canvas.setFillColor(QUIET)
        self.canvas.drawString(
            MARGIN, 40, f"{self.paper.kind} {self.paper.number}"[:60]
        )
        self.canvas.drawRightString(
            WIDTH - MARGIN, 40, f"Page {self.canvas.getPageNumber()}"
        )

    def header(self) -> None:
        paper, canvas = self.paper, self.canvas
        width = 330
        names = simpleSplit(paper.business, self.heading, 28, width)[:3]
        contact = [
            line
            for text in paper.contact
            for line in simpleSplit(text, self.regular, 11, width)
        ]
        height = max(130, 60 + 32 * len(names) + 15 * len(contact))
        canvas.setFillColor(self.main)
        canvas.rect(0, HEIGHT - height, WIDTH, height, stroke=0, fill=1)
        canvas.saveState()
        clip = canvas.beginPath()
        clip.rect(0, HEIGHT - height, WIDTH, height)
        canvas.clipPath(clip, stroke=0, fill=0)
        canvas.setFillColor(self.dark)
        canvas.circle(WIDTH - 40, HEIGHT - 20, 150, stroke=0, fill=1)
        canvas.restoreState()
        canvas.setFillColor(white)
        y = HEIGHT - 58
        canvas.setFont(self.heading, 28)
        for line in names:
            canvas.drawString(MARGIN, y, line)
            y -= 32
        canvas.setFont(self.regular, 11)
        for line in contact:
            canvas.drawString(MARGIN, y + 8, line)
            y -= 15
        canvas.setFont(self.heading, 22)
        canvas.drawRightString(WIDTH - MARGIN, HEIGHT - 56, paper.kind)
        canvas.setFont(self.bold, 12)
        canvas.drawRightString(WIDTH - MARGIN, HEIGHT - 76, paper.number)
        self.y = HEIGHT - height - 30

    def parties(self) -> None:
        """Who it is for on the left, dates on the right."""
        top = self.y
        if self.paper.customer:
            self.write("For", MARGIN, 280, 10, color=QUIET)
            for index, line in enumerate(self.paper.customer):
                self.write(line, MARGIN, 280, 12, self.bold if index == 0 else None)
        left = self.y
        self.y = top
        for label, value in self.paper.facts:
            self.canvas.setFont(self.regular, 11)
            self.canvas.setFillColor(QUIET)
            self.canvas.drawString(370, self.y - 11, label)
            self.canvas.setFont(self.bold, 11)
            self.canvas.setFillColor(INK)
            self.canvas.drawRightString(WIDTH - MARGIN, self.y - 11, value)
            self.y -= 18
        self.y = min(left, self.y) - 18

    def work(self) -> None:
        self.write(
            self.paper.title, MARGIN, WIDTH - 2 * MARGIN, 20, self.heading, gap=1.25
        )
        self.y -= 8
        for line in self.paper.includes:
            self.room(18)
            self.canvas.setFillColor(self.main)
            self.canvas.circle(MARGIN + 4, self.y - 8, 3, stroke=0, fill=1)
            self.write(line, MARGIN + 18, WIDTH - 2 * MARGIN - 18, 12)
            self.y -= 3
        self.y -= 14

    def totals(self) -> None:
        paper, canvas = self.paper, self.canvas
        height = 22 * (len(paper.lines) + len(paper.after_total)) + 62
        self.room(height)
        canvas.setFillColor(self.tint)
        canvas.roundRect(
            MARGIN,
            self.y - height,
            WIDTH - 2 * MARGIN,
            height,
            12,
            stroke=0,
            fill=1,
        )

        def small(rows: list[tuple[str, str]], y: float) -> float:
            for label, value in rows:
                canvas.setFillColor(INK)
                canvas.setFont(self.regular, 12)
                canvas.drawString(MARGIN + 18, y, label)
                canvas.drawRightString(WIDTH - MARGIN - 18, y, value)
                y -= 22
            return y

        y = small(paper.lines, self.y - 26)
        canvas.setFillColor(INK)
        canvas.setFont(self.bold, 14)
        canvas.drawString(MARGIN + 18, y - 10, paper.total[0])
        canvas.setFont(self.heading, 28)
        canvas.setFillColor(self.main)
        canvas.drawRightString(WIDTH - MARGIN - 18, y - 13, paper.total[1])
        small(paper.after_total, y - 40)
        self.y -= height + 22

    def render(self) -> bytes:
        self.header()
        self.parties()
        self.work()
        self.totals()
        for line in [self.paper.note]:
            if line:
                self.write(line, MARGIN, WIDTH - 2 * MARGIN, 12)
                self.y -= 6
        if self.paper.sample:
            self.write(
                "This is a sample. It is not a real "
                f"{self.paper.kind.lower()} and nothing is owed.",
                MARGIN,
                WIDTH - 2 * MARGIN,
                12,
                self.bold,
            )
        self.footer()
        self.canvas.save()
        return self.buffer.getvalue()


def render(paper: Paper) -> bytes:
    return Page(paper).render()
