from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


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
    # All accounts together, so a rush of sign-ups cannot run up a bill.
    ai_questions_for_everyone: int = 5000
    router_timeout_seconds: float = 8.0
    # Reminder emails are off until a mail server and a sender address are set.
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    mail_from: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def can_email(self) -> bool:
        return bool(self.smtp_host and self.mail_from)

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
