"""Sends email through the mail server in the settings."""

from email.message import EmailMessage
import smtplib

from api.config import Settings

THIS_COMPUTER = ("localhost", "127.0.0.1")


def deliver(mail: EmailMessage, settings: Settings) -> None:
    """Always encrypted, except to a test mail server on this computer."""
    kind = smtplib.SMTP_SSL if settings.smtp_port == 465 else smtplib.SMTP
    with kind(settings.smtp_host, settings.smtp_port, timeout=20) as server:
        if settings.smtp_port != 465 and settings.smtp_host not in THIS_COMPUTER:
            server.starttls()
        if settings.smtp_username:
            server.login(settings.smtp_username, settings.smtp_password)
        server.send_message(mail)
