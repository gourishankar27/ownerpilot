"""Emails customers about late invoices. Run it every hour:

    uv run --project apps/api python -m api.work.reminders

Only invoices whose owner turned reminders on are included. A customer gets at most
three emails per due date, always between 9 AM and 6 PM where the owner is.
"""

from datetime import datetime
from email.message import EmailMessage
from email.utils import formataddr, parseaddr
import logging
import smtplib
from typing import Any
from zoneinfo import ZoneInfo

from api.config import Settings, get_settings
from api.rfq.db import connection

from .db import Account, migrate
from .jobs import load_job, lock_job
from .models import Job
from .papers import draw_invoice
from .pdf import long_date, money

logger = logging.getLogger(__name__)

DAYS_LATE = (1, 7, 14)
HOURS = range(9, 18)
# Keeps one account from sending a flood of email.
DAILY_LIMIT = 30

WAITING = """
    select j.id, j.workspace_id, w.name as business_name, p.time_zone, p.email
    from work.invoices i
    join work.jobs j on j.id = i.job_id
    join work.profiles p on p.workspace_id = j.workspace_id
    join public.business_workspaces w on w.id = j.workspace_id
    where i.auto_remind and i.sent_at is not null and not j.is_sample
      and j.customer_email <> '' and i.due_on < current_date + 1
      and i.total_cents > (
          select coalesce(sum(cents), 0) from work.payments where job_id = j.id)
    order by i.due_on
"""


def one_line(text: str) -> str:
    return " ".join(text.split())


def write_email(
    job: Job, business: str, reply_to: str, pdf: bytes, settings: Settings
) -> EmailMessage:
    name = one_line(business)
    mail = EmailMessage()
    mail["Subject"] = one_line(f"Reminder: {job.title}, {job.invoice.number}")
    mail["From"] = formataddr((name, parseaddr(settings.mail_from)[1]))
    mail["To"] = job.customer_email
    if reply_to:
        mail["Reply-To"] = reply_to
    mail["Auto-Submitted"] = "auto-generated"
    hello = f"Hi {one_line(job.customer_name)}," if job.customer_name else "Hi,"
    mail.set_content(
        f"{hello}\n\n"
        f"This is a friendly reminder that {money(job.owed.cents)} for "
        f"{one_line(job.title)} was due on {long_date(job.owed.due_on)}. "
        "The invoice is attached.\n\n"
        "If you already paid, thank you, and please ignore this email.\n\n"
        f"{name}\n"
    )
    mail.add_attachment(
        pdf,
        maintype="application",
        subtype="pdf",
        filename=f"Invoice-{job.invoice.number}.pdf",
    )
    return mail


def deliver(mail: EmailMessage, settings: Settings) -> None:
    kind = smtplib.SMTP_SSL if settings.smtp_port == 465 else smtplib.SMTP
    with kind(settings.smtp_host, settings.smtp_port, timeout=20) as server:
        if settings.smtp_port != 465:
            server.starttls()
        if settings.smtp_username:
            server.login(settings.smtp_username, settings.smtp_password)
        server.send_message(mail)


def remind(row: dict[str, Any], send) -> bool:
    """Send one reminder if one is due now. The job stays locked until it is sent,
    so a payment saved at the same moment is never followed by a reminder."""
    settings = get_settings()
    if datetime.now(ZoneInfo(row["time_zone"])).hour not in HOURS:
        return False
    with connection() as conn:
        me = Account(conn, str(row["workspace_id"]), row["business_name"])
        lock_job(me, row["id"])
        job = load_job(me, row["id"])
        if not (job.invoice and job.invoice.auto_remind and job.owed):
            return False
        reached = [days for days in DAYS_LATE if days <= job.owed.days_late]
        if not reached:
            return False
        # Skipped reminders are not sent late: only the latest one counts.
        fresh = me.one(
            """
            insert into work.reminders(job_id, due_on, days_late)
            select %s, %s, %s
            where not exists (select 1 from work.reminders
                              where job_id = %s and due_on = %s and days_late >= %s)
              and (select count(*) from work.reminders r join work.jobs j on j.id = r.job_id
                   where j.workspace_id = %s and r.sent_at > now() - interval '1 day') < %s
            returning job_id
            """,
            job.id,
            job.invoice.due_on,
            reached[-1],
            job.id,
            job.invoice.due_on,
            reached[-1],
            me.workspace,
            DAILY_LIMIT,
        )
        if fresh is None:
            return False
        pdf = draw_invoice(me, job)
        send(
            write_email(job, row["business_name"], row["email"], pdf, settings),
            settings,
        )
    return True


def run(send=deliver) -> int:
    """Send every reminder that is due and return how many were sent."""
    if not get_settings().can_email:
        logger.info("Reminder emails are off: SMTP_HOST and MAIL_FROM are not set.")
        return 0
    migrate()
    with connection() as conn:
        waiting = conn.execute(WAITING).fetchall()
    sent = 0
    for row in waiting:
        try:
            sent += remind(row, send)
        except Exception:
            # Nothing was recorded, so the next run tries this one again.
            logger.exception("A reminder for job %s was not sent.", row["id"])
    logger.info("Sent %s of %s waiting reminders.", sent, len(waiting))
    return sent


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run()
