from functools import lru_cache

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


# Quotes and invoices, automatic reminders, receipts and photos, tax, and the planner
# with its alerts and people to write to.
PARTS = {"papers", "reminders", "photos", "tax", "planner"}


class Settings(BaseSettings):
    app_name: str = "ownerpilot-api"
    app_env: str = "development"
    cors_origins: str = "http://localhost:3000"
    database_url: str = "postgresql://postgres:postgres@localhost:5433/ownerpilot"
    demo_workspace_slug: str = "maple-street-bakery"
    demo_workspace_name: str = "Maple Street Bakery"
    ollama_base_url: str = "http://localhost:11434"
    openai_api_key: str = ""
    anthropic_api_key: str = ""
    gemini_api_key: str = ""
    openrouter_api_key: str = ""
    # The helper and spoken jobs are off until there is an Anthropic key.
    ai_model: str = "claude-haiku-5-5"
    ai_questions_a_month: int = 5
    ai_questions_a_month_paid: int = 200
    # All accounts together, so a rush of sign-ups cannot run up a bill.
    ai_questions_for_everyone: int = 5000
    router_timeout_seconds: float = 8.0
    # Reminder emails are off until a mail server and a sender address are set.
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    mail_from: str = ""
    # Gets a letter when someone reports an answer of the AI helper.
    support_email: str = ""

    # The address people open, for coming back from Stripe.
    app_url: str = "http://localhost:3000"
    # Paid plans are off until all of the first three are set. See docs/deployment.md.
    stripe_secret_key: str = ""
    stripe_webhook_secret: str = ""
    stripe_price_month: str = ""
    stripe_price_year: str = ""
    stripe_address: str = "https://api.stripe.com"
    # New jobs and products a month on the free plan. Zero means no limit.
    free_jobs_a_month: int = 0
    # What only the paid plan has, such as "papers,photos". See paid_part_list.
    paid_parts: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @model_validator(mode="after")
    def known_parts(self) -> "Settings":
        # A typo must stop the server, not quietly give a part away.
        if unknown := set(self.paid_part_list) - PARTS:
            raise ValueError(f"PAID_PARTS has unknown names: {sorted(unknown)}")
        return self

    @property
    def can_email(self) -> bool:
        return bool(self.smtp_host and self.mail_from)

    @property
    def can_sell(self) -> bool:
        return bool(
            self.stripe_secret_key
            and self.stripe_webhook_secret
            and self.stripe_price_month
        )

    @property
    def paid_part_list(self) -> list[str]:
        return [part.strip() for part in self.paid_parts.split(",") if part.strip()]

    @property
    def can_ask(self) -> bool:
        return bool(self.anthropic_api_key)

    @property
    def origin_list(self) -> list[str]:
        return [
            origin.strip() for origin in self.cors_origins.split(",") if origin.strip()
        ]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
